/**
 * Order Management App
 * Main entry point for the application
 *
 * @format
 */

import React, { useEffect } from 'react';
import { Image, StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider as PaperProvider } from 'react-native-paper';

// Import screens
import DashboardScreen from './src/screens/DashboardScreen';
import CreateOrderScreen from './src/screens/CreateOrderScreen';
import CustomerMasterScreen from './src/screens/CustomerMasterScreen';
import ProductMasterScreen from './src/screens/ProductMasterScreen';
import OrderListScreen from './src/screens/OrderListScreen';
import ProductMasterList from './src/screens/ProductMasterList';

// Import database helper
import DatabaseHelper from './src/database/DatabaseHelper';

const Stack = createStackNavigator();

function App() {
  useEffect(() => {
    // Initialize database when app starts
    DatabaseHelper.initDatabase().catch(console.error);
  }, []);

  return (
    <SafeAreaProvider>
      <PaperProvider>
        <StatusBar barStyle="dark-content" backgroundColor="#1c8ce8ff" />
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Dashboard"
            screenOptions={{
              headerStyle: {
                backgroundColor: '#1c8ce8ff',
              },
              headerTintColor: '#fff',
              headerTitleStyle: {
                fontWeight: 'bold',
              },
              headerRight: () => (
                <Image
                  source={require('./src/assets/icons/logo.png')}
                  style={{
                    width: 36,
                    height: 36,
                    // border-
                    marginRight: 12,
                    resizeMode: 'contain',
                  }}
                />
              ),
            }}>
            <Stack.Screen 
              name="Dashboard" 
              component={DashboardScreen}
              options={{ title: 'Order Management' }}
            />
            <Stack.Screen 
              name="CustomerMaster" 
              component={CustomerMasterScreen}
              options={{ title: 'Customer Master' }}
            />
            <Stack.Screen 
              name="ProductMaster" 
              component={ProductMasterScreen}
              options={{ title: 'Product Master' }}
            />
            <Stack.Screen 
              name="CreateOrder" 
              component={CreateOrderScreen}
              options={{ title: 'Create Order' }}
            />
            <Stack.Screen 
              name="OrderListScreen" 
              component={OrderListScreen}
              options={{ title: 'Order List' }}
            />
            <Stack.Screen 
              name="ProductMasterList" 
              component={ProductMasterList}
              options={{ title: 'Product List' }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

export default App;
