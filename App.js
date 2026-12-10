import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Vibration } from 'react-native';

export default function App() {
  const [data, setData] = useState({ price: '---', signal: 'WAIT', confidence: '0%', expiry: '1 Min' });
  const [lastSignal, setLastSignal] = useState('WAIT');

  const fetchSignal = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/signal');
      const json = await res.json();
      setData(json);
      if (json.signal !== 'WAIT' && json.signal !== lastSignal) {
        Vibration.vibrate(400);
        setLastSignal(json.signal);
      }
    } catch (e) {
      setData({ price: 'Server Offline', signal: 'ERROR', confidence: '-', expiry: '-' });
    }
  };

  useEffect(() => {
    fetchSignal();
    const timer = setInterval(fetchSignal, 3000);
    return () => clearInterval(timer);
  }, []);

  const isUp = data.signal === 'UP';
  const isDown = data.signal === 'DOWN';

  return (
    <View style={styles.container}>
      <Text style={styles.badge}>OLYMPTADE OTC LIVE</Text>
      <Text style={styles.header}>ASIA COMPOSITE INDEX</Text>
      <Text style={styles.price}>{data.price}</Text>

      <View style={[styles.signalBox, isUp ? styles.upBox : isDown ? styles.downBox : styles.waitBox]}>
        <Text style={styles.signalLabel}>NEXT 1 MIN SIGNAL</Text>
        <Text style={styles.signalText}>{data.signal}</Text>
        <Text style={styles.subText}>Accuracy: {data.confidence}  |  Expiry: {data.expiry}</Text>
      </View>

      <TouchableOpacity style={styles.btn} onPress={fetchSignal}>
        <Text style={styles.btnText}>REFRESH SIGNAL</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16', alignItems: 'center', justifyContent: 'center', padding: 20 },
  badge: { color: '#38bdf8', fontSize: 12, fontWeight: 'bold', letterSpacing: 1.5, marginBottom: 6 },
  header: { color: '#e2e8f0', fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  price: { color: '#ffffff', fontSize: 42, fontWeight: 'bold', marginBottom: 30 },
  signalBox: { width: '100%', paddingVertical: 35, paddingHorizontal: 20, borderRadius: 20, alignItems: 'center', marginBottom: 30 },
  upBox: { backgroundColor: '#16a34a' },
  downBox: { backgroundColor: '#dc2626' },
  waitBox: { backgroundColor: '#1e293b' },
  signalLabel: { color: '#cbd5e1', fontSize: 12, fontWeight: 'bold', marginBottom: 8 },
  signalText: { color: '#ffffff', fontSize: 52, fontWeight: 'bold' },
  subText: { color: '#f1f5f9', fontSize: 14, marginTop: 10, fontWeight: '600' },
  btn: { backgroundColor: '#2563eb', paddingVertical: 16, paddingHorizontal: 36, borderRadius: 12, width: '100%', alignItems: 'center' },
  btnText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold', letterSpacing: 1 }
});
