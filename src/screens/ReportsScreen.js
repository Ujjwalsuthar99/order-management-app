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
  Chip,
} from 'react-native-paper';
import DatePicker from 'react-native-date-picker';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DatabaseHelper from '../database/DatabaseHelper';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';

const ReportsScreen = () => {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterData, setFilterData] = useState({
    customerName: '',
    dnNo: '',
  });
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [pdfBase64, setPdfBase64] = useState(null);

  const generatePDF = async () => {
    try {

      // const { filePath } = await PDFGenerator.generate({
      //   html: htmlContent,
      //   fileName: `Order_Report_${Date.now()}`,
      //   directory: 'docs',
      // });
      fetch('http://localhost:3000/generate-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orders: filteredOrders
        }),
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          Alert.alert('PDF Generated', 'PDF has been saved to: ' + data.filePath);
          setPdfBase64(data.pdfBase64);
          return data.filePath;
        } else {
          Alert.alert('Error', 'Failed to generate PDF');
        }
      })
      .catch(error => {
        Alert.alert('Error', 'Failed to generate PDF');
        console.error(error);
      });
  } catch (error) {
      Alert.alert('Error', 'Failed to generate PDF');
      console.error(error);
    }
  }
  const shareViaWhatsApp = async (base64String) => {
  try {
    // Create a file path
    const filePath = `${RNFS.CachesDirectoryPath}/order_report_${Date.now()}.pdf`;
    if (!pdfBase64) {
      console.log("No PDF base64 data available");
      Alert.alert('Error', 'No PDF available to share. Please generate the PDF first.');
      return;
    }
    // Write the base64 PDF to the file
    await RNFS.writeFile(filePath, pdfBase64, 'base64');

    // Share the file via WhatsApp
    await Share.open({
      url: `file://${filePath}`,
      type: 'application/pdf',
      social: Share.Social.WHATSAPP,
      failOnCancel: false,
    });
  } catch (error) {
    Alert.alert('Error', 'Failed to share PDF via WhatsApp');
    console.error(error);
  }
};

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const result = await DatabaseHelper.getAllOrders();
      const orderList = [];
      for (let i = 0; i < result.rows.length; i++) {
        orderList.push(result.rows.item(i));
      }
      setOrders(orderList);
      setFilteredOrders(orderList);
    } catch (error) {
      console.error('Error loading orders:', error);
      Alert.alert('Error', 'Failed to load orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadOrders();
  };

  const applyFilters = async () => {
    try {
      setLoading(true);
      // const result = await DatabaseHelper.getFilteredOrders(filterData, startDate, endDate);
      
      const orderList = [];
      // for (let i = 0; i < result.rows.length; i++) {
      //   orderList.push(result.rows.item(i));
      // }
      setFilteredOrders(orderList);
    } catch (error) {
      console.error('Error applying filters:', error);
      Alert.alert('Error', 'Failed to apply filters');
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setFilterData({customerName: '', dnNo: ''});
    setStartDate(null);
    setEndDate(null);
    setFilteredOrders(orders);
  };

  const calculateTotalAmount = () => {
    return filteredOrders.reduce((total, order) => total + (order.amount || 0), 0);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderOrder = ({item, index}) => (
    <Card style={styles.orderCard}>
      <Card.Content>
        <View style={styles.orderHeader}>
          <View style={styles.orderInfo}>
            <Title style={styles.customerName}>{item.customer_name}</Title>
            <Paragraph style={styles.orderDetails}>
              DN: {item.dn_no} | Color: {item.color} | Size: {item.size}
            </Paragraph>
            <Paragraph style={styles.orderDetails}>
              Qty: {item.qty} | Amount: ₹{item.amount}
            </Paragraph>
            <Paragraph style={styles.orderDate}>
              {formatDate(item.order_date)}
            </Paragraph>
          </View>
          <Chip style={styles.amountChip}>
            ₹{item.amount}
          </Chip>
        </View>
      </Card.Content>
    </Card>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="assessment" size={64} color="#ccc" />
      <Text style={styles.emptyText}>No orders found</Text>
      <Text style={styles.emptySubtext}>Create some orders first</Text>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#9C27B0" />
        <Text style={styles.loadingText}>Loading orders...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Filter Section */}
      <Card style={styles.filterCard}>
        <Card.Content>
          <Title style={styles.filterTitle}>Filter Orders</Title>
          <TextInput
            label="Customer Name"
            value={filterData.customerName}
            onChangeText={text => setFilterData({...filterData, customerName: text})}
            style={styles.input}
            mode="outlined"
          />
          <TextInput
            label="DN Number"
            value={filterData.dnNo}
            onChangeText={text => setFilterData({...filterData, dnNo: text})}
            style={styles.input}
            mode="outlined"
          />
          
          <View style={styles.dateContainer}>
            <Button
              mode="outlined"
              onPress={() => setShowStartDatePicker(true)}
              style={styles.dateButton}>
              {startDate ? startDate.toLocaleDateString() : 'Start Date'}
            </Button>
            <Button
              mode="outlined"
              onPress={() => setShowEndDatePicker(true)}
              style={styles.dateButton}>
              {endDate ? endDate.toLocaleDateString() : 'End Date'}
            </Button>
          </View>

          <View style={styles.filterButtons}>
            <Button
              mode="contained"
              onPress={applyFilters}
              style={styles.applyButton}
              labelStyle={styles.applyButtonText}>
              Apply Filters
            </Button>
            <Button
              mode="outlined"
              onPress={clearFilters}
              style={styles.clearButton}
              labelStyle={styles.clearButtonText}>
              Clear Filters
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Summary Section */}
      <View style={styles.summaryContainer}>
        <Card style={styles.summaryCard}>
          <Card.Content style={styles.summaryContent}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryNumber}>{filteredOrders.length}</Text>
              <Text style={styles.summaryLabel}>Total Orders</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryAmount}>₹{calculateTotalAmount().toFixed(2)}</Text>
              <Text style={styles.summaryLabel}>Total Amount</Text>
            </View>
          </Card.Content>
        </Card>
      </View>

      {/* PDF Section */}
      <View style={{flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: 16, marginBottom: 8}}>
        <Button
          icon="file-pdf"
          mode="contained"
          onPress={generatePDF}
          style={{flex: 1, marginRight: 8, backgroundColor: '#2196F3'}}
          labelStyle={{color: '#fff'}}
        >
          Generate PDF
        </Button>
        <Button
          icon="whatsapp"
          mode="contained"
          onPress={shareViaWhatsApp}
          style={{flex: 1, marginLeft: 8, backgroundColor: '#25D366'}}
          labelStyle={{color: '#fff'}}
        >
          Share WhatsApp
        </Button>
      </View>

      {/* Orders List */}
      <FlatList
        data={filteredOrders}
        renderItem={renderOrder}
        keyExtractor={item => item.id.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContainer}
      />

      {/* Date Pickers */}
      <DatePicker
        modal
        open={showStartDatePicker}
        date={startDate || new Date()}
        mode="date"
        onConfirm={(date) => {
          setStartDate(date);
          setShowStartDatePicker(false);
        }}
        onCancel={() => setShowStartDatePicker(false)}
      />
      
      <DatePicker
        modal
        open={showEndDatePicker}
        date={endDate || new Date()}
        mode="date"
        onConfirm={(date) => {
          setEndDate(date);
          setShowEndDatePicker(false);
        }}
        onCancel={() => setShowEndDatePicker(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  filterCard: {
    margin: 16,
    elevation: 4,
  },
  filterTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333',
  },
  input: {
    marginBottom: 16,
  },
  dateContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  dateButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  filterButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  applyButton: {
    backgroundColor: '#9C27B0',
    flex: 1,
    marginRight: 8,
  },
  applyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  clearButton: {
    flex: 1,
    marginLeft: 8,
  },
  clearButtonText: {
    color: '#9C27B0',
    fontSize: 16,
  },
  summaryContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  summaryCard: {
    elevation: 4,
  },
  summaryContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F3E5F5',
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 4,
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#9C27B0',
    marginBottom: 4,
  },
  summaryAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
  },
  listContainer: {
    padding: 16,
    flexGrow: 1,
  },
  orderCard: {
    marginBottom: 12,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderInfo: {
    flex: 1,
    marginRight: 12,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  orderDetails: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  orderDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  amountChip: {
    backgroundColor: '#9C27B0',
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

export default ReportsScreen;
