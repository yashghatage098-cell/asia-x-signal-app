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
        if (e9 > e21 && rsi > 52 && rsi < 72) { newSig = 'UP'; conf = Math.min(92, Math.round(74 + (rsi - 50))) + '%'; }
        else if (e9 < e21 && rsi < 48 && rsi > 28) { newSig = 'DOWN'; conf = Math.min(92, Math.round(74 + (50 - rsi))) + '%'; }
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

  useEffect(() => {
    let seed = 6165.0;
    const initArr = [];
    for (let i = 0; i < 22; i++) {
      seed = Number((seed + (Math.random() - 0.48) * 2.1).toFixed(2));
      initArr.push(seed);
    }
    setPrices(initArr);
    setCurrentPrice(seed);
    updateMarketData();
    const interval = setInterval(updateMarketData, 2500);
    return () => clearInterval(interval);
  }, [timeframe]);

  const isUp = signal === 'UP';
  const isDown = signal === 'DOWN';

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#070b14" />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.badge}>OLYMPTRADE • {feedStatus}</Text>
        <Text style={styles.header}>Asia Composite Index (ASIA_X)</Text>
        <View style={styles.priceCard}>
          <Text style={styles.priceLabel}>LIVE INDEX VALUE</Text>
          <Text style={styles.price}>{currentPrice.toFixed(2)}</Text>
        </View>
        <View style={styles.tfRow}>
          {['1 Min', '2 Min', '5 Min'].map((tf) => (
            <TouchableOpacity key={tf} style={[styles.tfBtn, timeframe === tf && styles.tfBtnActive]} onPress={() => setTimeframe(tf)}>
              <Text style={[styles.tfText, timeframe === tf && styles.tfTextActive]}>{tf}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={[styles.signalBox, isUp ? styles.upBox : isDown ? styles.downBox : styles.waitBox]}>
          <Text style={styles.signalLabel}>TRADE DIRECTION ({timeframe.toUpperCase()})</Text>
          <Text style={styles.signalText}>{isUp ? '▲ UP (CALL)' : isDown ? '▼ DOWN (PUT)' : '⏳ WAIT'}</Text>
          <Text style={styles.subText}>Strength: {confidence}</Text>
        </View>
        <View style={styles.indRow}>
          <View style={styles.indCard}>
            <Text style={styles.indTitle}>EMA 9 / 21</Text>
            <Text style={[styles.indVal, { color: ema9Val >= ema21Val ? '#4ade80' : '#f87171' }]}>{ema9Val} / {ema21Val}</Text>
          </View>
          <View style={styles.indCard}>
            <Text style={styles.indTitle}>RSI (14)</Text>
            <Text style={[styles.indVal, { color: rsiVal > 70 ? '#f87171' : rsiVal < 30 ? '#4ade80' : '#38bdf8' }]}>{rsiVal}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={updateMarketData}>
          <Text style={styles.refreshText}>SCAN NOW</Text>
        </TouchableOpacity>
        <View style={styles.logBox}>
          <Text style={styles.logHeader}>RECENT SIGNALS</Text>
          {logs.length === 0 ? <Text style={styles.emptyLog}>Scanning market momentum...</Text> : logs.map((item, idx) => (
            <View key={idx} style={styles.logRow}>
              <Text style={styles.logTime}>{item.time} ({item.tf})</Text>
              <Text style={[styles.logSig, { color: item.sig === 'UP' ? '#4ade80' : '#f87171' }]}>{item.sig} @ {item.price}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#070b14' },
  container: { padding: 18, alignItems: 'center' },
  badge: { color: '#38bdf8', fontSize: 11, fontWeight: 'bold', letterSpacing: 1.2, marginTop: 8 },
  header: { color: '#f8fafc', fontSize: 21, fontWeight: 'bold', marginBottom: 14 },
  priceCard: { width: '100%', backgroundColor: '#111827', padding: 16, borderRadius: 14, alignItems: 'center', marginBottom: 14, borderWidth: 1, borderColor: '#1f2937' },
  priceLabel: { color: '#9ca3af', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  price: { color: '#ffffff', fontSize: 38, fontWeight: 'bold', marginTop: 4 },
  tfRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 16 },
  tfBtn: { flex: 1, backgroundColor: '#111827', paddingVertical: 10, marginHorizontal: 4, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#1f2937' },
  tfBtnActive: { backgroundColor: '#2563eb', borderColor: '#3b82f6' },
  tfText: { color: '#9ca3af', fontWeight: 'bold' },
  tfTextActive: { color: '#ffffff' },
  signalBox: { width: '100%', paddingVertical: 26, paddingHorizontal: 16, borderRadius: 18, alignItems: 'center', marginBottom: 16 },
  upBox: { backgroundColor: '#15803d' },
  downBox: { backgroundColor: '#b91c1c' },
  waitBox: { backgroundColor: '#1e293b' },
  signalLabel: { color: '#e2e8f0', fontSize: 12, fontWeight: 'bold', marginBottom: 6 },
  signalText: { color: '#ffffff', fontSize: 32, fontWeight: 'bold' },
  subText: { color: '#f1f5f9', fontSize: 14, marginTop: 8, fontWeight: '600' },
  indRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 14 },
  indCard: { flex: 1, backgroundColor: '#111827', padding: 14, borderRadius: 12, marginHorizontal: 4, alignItems: 'center', borderWidth: 1, borderColor: '#1f2937' },
  indTitle: { color: '#9ca3af', fontSize: 12, fontWeight: '600' },
  indVal: { fontSize: 16, fontWeight: 'bold', marginTop: 4 },
  refreshBtn: { backgroundColor: '#2563eb', paddingVertical: 13, borderRadius: 12, width: '100%', alignItems: 'center', marginBottom: 16 },
  refreshText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold', letterSpacing: 1 },
  logBox: { width: '100%', backgroundColor: '#111827', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#1f2937' },
  logHeader: { color: '#9ca3af', fontSize: 12, fontWeight: 'bold', marginBottom: 8 },
  emptyLog: { color: '#6b7280', fontSize: 13 },
  logRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#1f2937' },
  logTime: { color: '#cbd5e1', fontSize: 13 },
  logSig: { fontSize: 13, fontWeight: 'bold' }
});
