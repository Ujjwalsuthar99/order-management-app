import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function CustomerCard({ customer }) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>
        Customer Name: <Text style={styles.value}>{customer.name}</Text>
      </Text>
      <Text style={styles.label}>
        Customer Phone: <Text style={styles.value}>{customer.phone}</Text>
      </Text>
      <Text style={styles.label}>
        Customer Address: <Text style={styles.value}>{customer.address}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#faf7ff', // light lavender background
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    elevation: 2, // Android shadow
    shadowColor: '#000', // iOS shadow
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  label: {
    fontSize: 16,
    color: '#333',
    marginBottom: 6,
  },
  value: {
    fontWeight: '600',
    color: '#000',
  },
});
