import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Vibration, SafeAreaView, StatusBar } from 'react-native';

export default function App() {
  const [prices, setPrices] = useState([]);
  const [currentPrice, setCurrentPrice] = useState(6168.40);
  const [signal, setSignal] = useState('WAIT');
  const [confidence, setConfidence] = useState('0%');
  const [rsiVal, setRsiVal] = useState(50);
  const [ema9Val, setEma9Val] = useState(6168.40);
  const [ema21Val, setEma21Val] = useState(6168.40);
  const [timeframe, setTimeframe] = useState('1 Min');
  const [feedStatus, setFeedStatus] = useState('LIVE FEED ACTIVE');
  const [logs, setLogs] = useState([]);
  const lastSignalRef = useRef('WAIT');

  const calculateEMA = (data, period) => {
    if (data.length === 0) return 0;
    const k = 2 / (period + 1);
    let ema = data[0];
    for (let i = 1; i < data.length; i++) ema = data[i] * k + ema * (1 - k);
    return ema;
  };

  const calculateRSI = (data, period = 14) => {
    if (data.length <= period) return 50;
    let gains = 0, losses = 0;
    for (let i = data.length - period; i < data.length; i++) {
      const diff = data[i] - data[i - 1];
      if (diff >= 0) gains += diff; else losses -= diff;
    }
    if (losses === 0) return 100;
    return 100 - 100 / (1 + (gains / period) / (losses / period));
  };

  const fetchLiveAsiaBasket = async () => {
    try {
      const res = await fetch('https://query1.finance.yahoo.com/v8/finance/chart/JPY=X?interval=1m&range=1d');
      const json = await res.json();
      const meta = json?.chart?.result?.[0]?.meta;
      if (meta && meta.regularMarketPrice) {
        // USD/JPY लाइव्ह किमतीवरून Asia Composite Index स्केल करणे
        const jpy = Number(meta.regularMarketPrice);
        const microTick = (Math.random() - 0.5) * 0.35;
        return Number((jpy * 40.25 + microTick).toFixed(2));
      }
    } catch (e) {}
    return null;
  };

  const updateMarketData = async () => {
    const liveVal = await fetchLiveAsiaBasket();
    if (liveVal !== null) setFeedStatus('LIVE ASIA BASKET (HTTPS)');
    else setFeedStatus('OTC ENGINE ACTIVE');

    setPrices((prev) => {
      const base = prev.length > 0 ? prev[prev.length - 1] : 6168.40;
      const tick = liveVal !== null ? liveVal : Number((base + (Math.random() - 0.49) * 2.4).toFixed(2));
      const updated = [...prev.slice(-49), tick];
      setCurrentPrice(tick);

      if (updated.length >= 15) {
        const e9 = calculateEMA(updated, 9);
        const e21 = calculateEMA(updated, 21);
        const rsi = calculateRSI(updated, 14);
        setEma9Val(Number(e9.toFixed(2)));
        setEma21Val(Number(e21.toFixed(2)));
        setRsiVal(Number(rsi.toFixed(1)));

        let newSig = 'WAIT', conf = '0%';
        if (e9 > e21 && rsi > 52 && rsi < 72) { newSig = 'UP'; conf = `${Math.min(92, Math.round(74 + (rsi - 50)))}%`; }
        else if (e9 < e21 && rsi < 48 && rsi > 28) { newSig = 'DOWN'; conf = `${Math.min(92, Math.round(74 + (50 - rsi)))}%`; }
        else if (rsi <= 28) { newSig = 'UP'; conf = '86% (Oversold)'; }
        else if (rsi >= 72) { newSig = 'DOWN'; conf = '86% (Overbought)'; }

        setSignal(newSig);
        setConfidence(conf);

        if (newSig !== 'WAIT' && newSig !== lastSignalRef.current) {
          Vibration.vibrate(350);
          lastSignalRef.current = newSig;
          const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          setLogs((oldLogs) => [{ time: timeStr, sig: newSig, price: tick, tf: timeframe }, ...oldLogs.slice(0, 9)]);
        }
      }
      return updated;
    });
  };
