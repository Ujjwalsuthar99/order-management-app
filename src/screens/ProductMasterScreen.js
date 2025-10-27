  import React, {useState, useEffect} from 'react';
  import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Alert,
    RefreshControl,
    ScrollView
  } from 'react-native';
  import {
    Card,
    Title,
    Paragraph,
    TextInput,
    Button,
    ActivityIndicator,
  } from 'react-native-paper';
  import Icon from 'react-native-vector-icons/MaterialIcons';
  import DatabaseHelper from '../database/DatabaseHelper';

  const ProductMasterScreen = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [formData, setFormData] = useState({
      dn_no: '',
      color: '',
      // sizes: small, medium, large, xl, xxl, xxxl (store as numbers/text)
      s: '',
      m: '',
      l: '',
      xl: '',
      xxl: '',
      xxxl: '',
      amount: '',
    });

    useEffect(() => {
      loadProducts();
    }, []);

    const loadProducts = async () => {
      try {
        setLoading(true);
        const result = await DatabaseHelper.getAllProducts();
        const productList = [];
        for (let i = 0; i < result.rows.length; i++) {
          productList.push(result.rows.item(i));
        }
        setProducts(productList);
      } catch (error) {
        console.error('Error loading products:', error);
        Alert.alert('Error', 'Failed to load products');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };

    const handleRefresh = () => {
      setRefreshing(true);
      loadProducts();
    };

    const handleAddProduct = async () => {
      // validate dn_no, color and amount remain required; qty will be sum of sizes
      if (!formData.dn_no.trim() || !formData.color.trim() || !formData.amount.trim()) {
        Alert.alert('Error', 'Please fill DN, Color and Amount');
        return;
      }

      // parse sizes to integers (0 if empty)
      const sizes = {
        s: parseInt(formData.s || '0', 10) || 0,
        m: parseInt(formData.m || '0', 10) || 0,
        l: parseInt(formData.l || '0', 10) || 0,
        xl: parseInt(formData.xl || '0', 10) || 0,
        xxl: parseInt(formData.xxl || '0', 10) || 0,
        xxxl: parseInt(formData.xxxl || '0', 10) || 0,
      };

      const totalQty = Object.values(sizes).reduce((sum, v) => sum + v, 0);
      const amount = parseFloat(formData.amount);

      if (totalQty < 1) {
        Alert.alert('Error', 'Please enter quantity for at least one size');
        return;
      }

      if (isNaN(amount) || amount <= 0) {
        Alert.alert('Error', 'Amount must be greater than 0');
        return;
      }

      try {
        // Check if DN number already exists
        const existingProduct = await DatabaseHelper.getProductByDnNo(formData.dn_no.trim());
        if (existingProduct) {
          Alert.alert('Error', 'DN Number already exists');
          return;
        }

        console.log('Inserting product with formData:', formData, 'and totalQty:', totalQty);

        try {
          const res = await DatabaseHelper.insertProduct({
            dn_no: formData.dn_no.trim(),
            color: formData.color.trim(),
            s: formData.s.trim() || '0',
            m: formData.m.trim() || '0',
            l: formData.l.trim() || '0',
            xl: formData.xl.trim() || '0',
            xxl: formData.xxl.trim() || '0',
            xxxl: formData.xxxl.trim() || '0',
            amount: amount,
          });
          // const res = await DatabaseHelper.getAllProducts();

          console.log('insertProduct result:', res);
        } catch (err) {
          console.error('insertProduct threw:', err, 'typeof:', typeof err);
          Alert.alert('Error', err?.message || JSON.stringify(err) || 'Failed to add product');
          return;
        }

        setFormData({
          dn_no: '',
          color: '',
          s: '',
          m: '',
          l: '',
          xl: '',
          xxl: '',
          xxxl: '',
          amount: '',
        });
        loadProducts();
        Alert.alert('Success', 'Product added successfully');
      } catch (error) {
        console.error('Error adding product:', error);
        Alert.alert('Error', 'Failed to add product');
      }
    };

    const handleDeleteProduct = (id, dnNo) => {
      Alert.alert(
        'Delete Product',
        `Are you sure you want to delete DN: ${dnNo}?`,
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await DatabaseHelper.deleteProduct(id);
                loadProducts();
                Alert.alert('Success', 'Product deleted successfully');
              } catch (error) {
                console.error('Error deleting product:', error);
                Alert.alert('Error', 'Failed to delete product');
              }
            },
          },
        ]
      );
    };

    const renderProduct = ({item}) => (
      <Card style={styles.productCard}>
        <Card.Content>
          <View style={styles.productHeader}>
            <View style={styles.productInfo}>
              <Title style={styles.productDnNo}>DN: {item.dn_no}</Title>
              <Paragraph style={styles.productDetails}>
                Color: {item.color} | Size: {item.size}
              </Paragraph>
              <Paragraph style={styles.productDetails}>
                Qty: {item.qty} | Amount: ₹{item.amount}
              </Paragraph>
            </View>
            <Button
              mode="outlined"
              onPress={() => handleDeleteProduct(item.id, item.dn_no)}
              style={styles.deleteButton}
              labelStyle={styles.deleteButtonText}>
              Delete
            </Button>
          </View>
        </Card.Content>
      </Card>
    );

    const renderEmptyState = () => (
      <View style={styles.emptyState}>
        <Icon name="inventory" size={64} color="#ccc" />
        <Text style={styles.emptyText}>No products found</Text>
        <Text style={styles.emptySubtext}>Add your first product above</Text>
      </View>
    );

    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      );
    }

    return (
      <ScrollView style={styles.container}>
        <Card style={styles.formCard}>
          <Card.Content>
            <Title style={styles.formTitle}>Add New Product</Title>
            <TextInput
              label="DN Number"
              value={formData.dn_no}
              onChangeText={text => setFormData({...formData, dn_no: text})}
              style={styles.input}
              mode="outlined"
            />
            <TextInput
              label="Color"
              value={formData.color}
              onChangeText={text => setFormData({...formData, color: text})}
              style={styles.input}
              mode="outlined"
            />

            {/* size quantity inputs */}
            <Text style={{marginBottom: 8, fontWeight: '600'}}>Size Quantities</Text>
            <TextInput
              label="Small"
              value={formData.s}
              onChangeText={text => setFormData({...formData, s: text})}
              style={styles.input}
              mode="outlined"
              keyboardType="numeric"
            />
            <TextInput
              label="Medium"
              value={formData.m}
              onChangeText={text => setFormData({...formData, m: text})}
              style={styles.input}
              mode="outlined"
              keyboardType="numeric"
            />
            <TextInput
              label="Large"
              value={formData.l}
              onChangeText={text => setFormData({...formData, l: text})}
              style={styles.input}
              mode="outlined"
              keyboardType="numeric"
            />
            <TextInput
              label="XL"
              value={formData.xl}
              onChangeText={text => setFormData({...formData, xl: text})}
              style={styles.input}
              mode="outlined"
              keyboardType="numeric"
            />
            <TextInput
              label="XXL"
              value={formData.xxl}
              onChangeText={text => setFormData({...formData, xxl: text})}
              style={styles.input}
              mode="outlined"
              keyboardType="numeric"
            />
            <TextInput
              label="XXXL"
              value={formData.xxxl}
              onChangeText={text => setFormData({...formData, xxxl: text})}
              style={styles.input}
              mode="outlined"
              keyboardType="numeric"
            />

            <TextInput
              label="Rate (₹)"
              value={formData.amount}
              onChangeText={text => setFormData({...formData, amount: text})}
              style={styles.input}
              mode="outlined"
              keyboardType="numeric"
            />
            <Button
              mode="contained"
              onPress={handleAddProduct}
              style={styles.addButton}
              labelStyle={styles.addButtonText}>
              Add Product
            </Button>
          </Card.Content>
        </Card>

        {/* <FlatList
          data={products}
          renderItem={renderProduct}
          keyExtractor={item => item.id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={styles.listContainer}
        /> */}
      </ScrollView>
    );
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#F5F5F5',
    },
    formCard: {
      margin: 16,
      elevation: 4,
    },
    formTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      marginBottom: 16,
      color: '#333',
    },
    input: {
      marginBottom: 16,
    },
    addButton: {
      backgroundColor: '#4CAF50',
      marginTop: 8,
    },
    addButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: 'bold',
    },
    listContainer: {
      padding: 16,
      flexGrow: 1,
    },
    productCard: {
      marginBottom: 12,
      elevation: 2,
    },
    productHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
    },
    productInfo: {
      flex: 1,
      marginRight: 12,
    },
    productDnNo: {
      fontSize: 16,
      fontWeight: 'bold',
      color: '#333',
      marginBottom: 4,
    },
    productDetails: {
      fontSize: 14,
      color: '#666',
      marginBottom: 2,
    },
    deleteButton: {
      borderColor: '#f44336',
    },
    deleteButtonText: {
      color: '#f44336',
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 40,
    },
    emptyText: {
      fontSize: 18,
      color: '#666',
      marginTop: 16,
      marginBottom: 8,
    },
    emptySubtext: {
      fontSize: 14,
      color: '#999',
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      marginTop: 16,
      fontSize: 16,
      color: '#666',
    },
  });

  export default ProductMasterScreen;
