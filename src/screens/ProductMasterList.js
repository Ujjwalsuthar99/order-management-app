import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  TextInput,
  Button,
  Chip,
  ActivityIndicator,
} from 'react-native-paper';
import DatabaseHelper from '../database/DatabaseHelper';

const ProductMasterList = ({ navigation }) => {
  const [products, setProducts] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const result = await DatabaseHelper.getAllProducts();
      const list = [];
      for (let i = 0; i < result.rows.length; i++) {
        list.push(result.rows.item(i));
      }
      setProducts(list);
      setFiltered(list.slice(0, 10)); // show only first 10
    } catch (error) {
      console.error('Load products error', error);
      Alert.alert('Error', 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsub = navigation?.addListener?.('focus', loadProducts);
    loadProducts();
    return () => unsub && unsub();
  }, []);

  const onSearch = (text) => {
    setSearchQuery(text);
    if (!text.trim()) {
      setFiltered(products.slice(0, 10));
      return;
    }
    const lower = text.toLowerCase();
    const results = products.filter(
      (p) =>
        p.dn_no?.toString().toLowerCase().includes(lower) ||
        p.id?.toString().toLowerCase().includes(lower)
    );
    setFiltered(results);
  };

  const onChangeField = (id, field, value) => {
    setFiltered((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

   const onSave = async (item) => {
    try {
      const newQty = Number(item.s) + Number(item.m) + Number(item.l) + Number(item.xl) + Number(item.xxl) + Number(item.xxxl);
      setSaving(true);
      await DatabaseHelper.updateProductQty(item.dn_no, newQty, {
        s: Number(item.s),
        m: Number(item.m),
        l: Number(item.l),
        xl: Number(item.xl),
        xxl: Number(item.xxl),
        xxxl: Number(item.xxxl),
      });
      Alert.alert('Success', 'Product updated successfully!', [
        {text: 'OK', onPress: () => navigation.goBack()}
      ]);
    } catch (error) {
      console.error('Update failed', error);
      Alert.alert('Error', 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  const renderProduct = ({ item }) => (
    <Card style={styles.card}>
      <Card.Content>
        <View style={styles.header}>
          <Chip style={styles.title}>DN: {item.dn_no}</Chip>
          <Chip style={styles.chip}>{`Qty: ${(Number(item.s) + Number(item.m) + Number(item.l) + Number(item.xl) + Number(item.xxl) + Number(item.xxxl))?.toString() || ''}`}</Chip>
          <Chip style={styles.chip}>#{item.id}</Chip>
        </View>

        <TextInput
          label="Color"
          value={item.color?.toString() || ''}
          mode="outlined"
          style={styles.input}
          onChangeText={(text) => onChangeField(item.id, 'color', text)}
        />
        <TextInput
          label="Rate (₹)"
          value={item.amount?.toString() || ''}
          mode="outlined"
          keyboardType="numeric"
          style={styles.input}
          onChangeText={(text) => onChangeField(item.id, 'amount', text)}
        />
        
        {/* Editable Sizes */}
        <View style={styles.sizeRow}>
          {['s', 'm', 'l'].map((size) => (
            <View key={size} style={{ flex: 1, marginHorizontal: 2 }}>
              <TextInput
                label={size.toUpperCase()}
                value={item[size]?.toString() || ''}
                mode="outlined"
                keyboardType="numeric"
                onChangeText={(text) => onChangeField(item.id, size, text)}
              />
            </View>
          ))}
        </View>
        <View style={styles.sizeRow}>
          {['xl', 'xxl', 'xxxl'].map((size) => (
            <View key={size} style={{ flex: 1, marginHorizontal: 2 }}>
              <TextInput
                label={size.toUpperCase()}
                value={item[size]?.toString() || ''}
                mode="outlined"
                keyboardType="numeric"
                onChangeText={(text) => onChangeField(item.id, size, text)}
              />
            </View>
          ))}
        </View>

        <Button
          mode="contained"
          onPress={() => onSave(item)}
          loading={saving}
          style={styles.saveBtn}
        >
          Save
        </Button>
      </Card.Content>
    </Card>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
          <View style={styles.container}>
            <TextInput
              label="Search by DN No or ID"
              value={searchQuery}
              onChangeText={onSearch}
              style={styles.searchInput}
              mode="outlined"
            />

            {filtered.length === 0 ? (
              <View style={styles.center}>
                <Paragraph>No products found</Paragraph>
              </View>
            ) : (
              <FlatList
                data={filtered}
                renderItem={renderProduct}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
              />
            )}
          </View>
      </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  searchInput: { margin: 16 },
  card: { marginBottom: 12 },
  title: { fontSize: 16 },
  chip: { alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  sizes: { marginTop: 6, color: '#555' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quantity: {
    color: '#000',
    backgroundColor: '#e0e0e0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontWeight: 'bold',
    alignSelf: 'center',
  },
  sizeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  input: {
    marginTop: 8,
  },
  saveBtn: {
    marginTop: 16,
    backgroundColor: '#2196F3',
  },
});

export default ProductMasterList;
