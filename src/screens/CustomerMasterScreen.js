import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  RefreshControl,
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

const CustomerMasterScreen = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
  });

  useEffect(() => {
    loadCustomers();
  }, []);


  const handleEditCustomer = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
    });
  };

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const result = await DatabaseHelper.getAllCustomers();
      const customerList = [];
      for (let i = 0; i < result.rows.length; i++) {
        customerList.push(result.rows.item(i));
      }
      setCustomers(customerList);
    } catch (error) {
      console.error('Error loading customers:', error);
      Alert.alert('Error', 'Failed to load customers');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadCustomers();
  };

  const handleAddCustomer = async () => {
    if (!formData.name.trim() || !formData.phone.trim() || !formData.address.trim()) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    try {
      await DatabaseHelper.insertCustomer({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        address: formData.address.trim(),
      });

      setFormData({name: '', phone: '', address: ''});
      loadCustomers();
      Alert.alert('Success', 'Customer added successfully');
    } catch (error) {
      console.error('Error adding customer:', error);
      Alert.alert('Error', 'Failed to add customer');
    }
  };

  const handleUpdateCustomer = async () => {
    if (!formData.name.trim() || !formData.phone.trim() || !formData.address.trim()) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    try {
      await DatabaseHelper.updateCustomer({
        id: editingCustomer.id,
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        address: formData.address.trim(),
      });

      setEditingCustomer(null);
      setFormData({ name: '', phone: '', address: '' });
      loadCustomers();
      Alert.alert('Success', 'Customer updated successfully');
    } catch (error) {
      console.error('Error updating customer:', error);
      Alert.alert('Error', 'Failed to update customer');
    }
  };

  const handleDeleteCustomer = (id, name) => {
    Alert.alert(
      'Delete Customer',
      `Are you sure you want to delete ${name}?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseHelper.deleteCustomer(id);
              loadCustomers();
              Alert.alert('Success', 'Customer deleted successfully');
            } catch (error) {
              console.error('Error deleting customer:', error);
              Alert.alert('Error', 'Failed to delete customer');
            }
          },
        },
      ]
    );
  };

  const renderCustomer = ({item}) => (
    <Card style={styles.customerCard}>
      <Card.Content>
        <View style={styles.customerHeader}>
          <View style={styles.customerInfo}>
            <Title style={styles.customerName}>{item.name}</Title>
            <Paragraph style={styles.customerPhone}>{item.phone}</Paragraph>
            <Paragraph style={styles.customerAddress}>{item.address}</Paragraph>
            <Paragraph style={styles.customerTransportName}>{item.transportName}</Paragraph>
          </View>
          <Button
            mode="outlined"
            onPress={() => handleEditCustomer(item)}
            style={styles.editButton}
            labelStyle={styles.editButtonText}>
            Edit
          </Button>
          <Button
            mode="outlined"
            onPress={() => handleDeleteCustomer(item.id, item.name)}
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
      <Icon name="person-outline" size={64} color="#ccc" />
      <Text style={styles.emptyText}>No customers found</Text>
      <Text style={styles.emptySubtext}>Add your first customer above</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text style={styles.loadingText}>Loading customers...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Card style={styles.formCard}>
        <Card.Content>
          <Title style={styles.formTitle}>Add New Customer</Title>
          <TextInput
            label="Customer Name"
            value={formData.name}
            onChangeText={text => setFormData({...formData, name: text})}
            style={styles.input}
            mode="outlined"
          />
          <TextInput
            label="Phone Number"
            value={formData.phone}
            onChangeText={text => {
              // Allow only numbers and limit to 10 digits
              const cleaned = text.replace(/[^0-9]/g, '').slice(0, 10);
              setFormData({...formData, phone: cleaned});
            }}
            style={styles.input}
            mode="outlined"
            keyboardType="phone-pad"
            maxLength={10}
          />
          <TextInput
            label="Address"
            value={formData.address}
            onChangeText={text => setFormData({...formData, address: text})}
            style={styles.input}
            mode="outlined"
            multiline
            numberOfLines={3}
          />
          <Button
            mode="contained"
            onPress={editingCustomer ? handleUpdateCustomer : handleAddCustomer}
            style={styles.addButton}
            labelStyle={styles.addButtonText}>
            {editingCustomer ? 'Update Customer' : 'Add Customer'}
          </Button>
        </Card.Content>
      </Card>

      <FlatList
        data={customers}
        renderItem={renderCustomer}
        keyExtractor={item => item.id.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContainer}
      />
    </View>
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
    backgroundColor: '#2196F3',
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
  customerCard: {
    marginBottom: 12,
    elevation: 2,
  },
  customerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  customerInfo: {
    flex: 1,
    marginRight: 12,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  customerPhone: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  customerAddress: {
    fontSize: 14,
    color: '#666',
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
  editButton: {
    borderColor: '#2196F3',
    marginRight: 8,
  },
  editButtonText: {
    color: '#2196F3',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default CustomerMasterScreen;
