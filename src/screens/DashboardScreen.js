import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image
} from 'react-native';
import {Card, Title, Paragraph} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';


const DashboardScreen = ({navigation}) => {
  const menuItems = [
    {
      id: 1,
      title: 'Add Customer',
      description: 'Add/Update Customer Master',
      // icon: 'person-add',
      icon: require('../assets/icons/person_add.png'),
      color: '#2196F3',
      screen: 'CustomerMaster',
    },
    {
      id: 2,
      title: 'Add DN Number',
      description: 'Add/Update Product Master',
      icon: require('../assets/icons/inventory1.png'),
      color: '#4CAF50',
      screen: 'ProductMaster',
    },
    {
      id: 3,
      title: 'Create Order',
      description: 'Create a new Order',
      // icon: 'add-box',
      icon: require('../assets/icons/add_box1.png'),
      color: '#FF9800', 
      screen: 'CreateOrder',
    },
    {
      id: 4,
      title: 'Order List Screen',
      description: 'View/Filter Orders',
      icon: require('../assets/icons/assessment.png'),
      color: '#9C27B0',
      screen: 'OrderListScreen',
    },
    {
      id: 5,
      title: 'Product List Screen',
      description: 'View/Filter Products',
      icon: require('../assets/icons/assessment.png'),
      color: '#000000',
      screen: 'ProductMasterList',
    },
  ];

  const renderMenuItem = item => (
    <TouchableOpacity
      key={item.id}
      style={styles.menuItem}
      onPress={() => navigation.navigate(item.screen)}>
      <Card style={[styles.card, {borderLeftColor: item.color}]}>
        <Card.Content style={styles.cardContent}>
          <View style={[styles.iconContainer, {backgroundColor: item.color + '20'}]}>
            {/* <Icon name={item.icon} size={30} color={item.color} /> */}
            <Image source={item.icon} style={{width: 30, height: 30, tintColor: item.color}} />
          </View>
          <View style={styles.textContainer}>
            <Title style={styles.cardTitle}>{item.title}</Title>
            <Paragraph style={styles.cardDescription}>{item.description}</Paragraph>
          </View>
          <Image source={require('../assets/icons/chevron_right.png')} style={{width: 30, height: 30}} />
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Azxon Management System</Text>
        <Text style={styles.headerSubtitle}>Manage your orders efficiently</Text>
      </View>

      <View style={styles.menuContainer}>
        {menuItems.map(renderMenuItem)}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Welcome to your Azxon Management Dashboard
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#1c8ce8ff',
    padding: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#E3F2FD',
  },
  menuContainer: {
    padding: 16,
  },
  menuItem: {
    marginBottom: 16,
  },
  card: {
    elevation: 4,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: '#666',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});

export default DashboardScreen;
