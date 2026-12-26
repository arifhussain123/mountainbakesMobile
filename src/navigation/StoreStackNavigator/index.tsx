import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  StoreNewOrderScreen,
  StoreOrderDetailScreen,
  StoreOrdersScreen,
  StoreReceiveOrderScreen,
  StoreSupplierDetailScreen,
  StoreSuppliersScreen,
} from '@/features/store';
import { Routes } from '../routes';
import type { StoreStackParamList } from '../types';

const Stack = createNativeStackNavigator<StoreStackParamList>();

/**
 * Dry Items Store. Suppliers and Purchase orders are two drawer rows over the
 * same screens (a supplier's page starts an order), so each row mounts this
 * stack with its own first screen and Back always returns to where it began.
 */
function StoreStack({ first }: { first: typeof Routes.STORE_SUPPLIERS | typeof Routes.STORE_ORDERS }) {
  return (
    <Stack.Navigator initialRouteName={first} screenOptions={{ headerShown: false }}>
      <Stack.Screen name={Routes.STORE_SUPPLIERS} component={StoreSuppliersScreen} />
      <Stack.Screen name={Routes.STORE_SUPPLIER_DETAIL} component={StoreSupplierDetailScreen} />
      <Stack.Screen name={Routes.STORE_ORDERS} component={StoreOrdersScreen} />
      <Stack.Screen name={Routes.STORE_ORDER_DETAIL} component={StoreOrderDetailScreen} />
      <Stack.Screen name={Routes.STORE_NEW_ORDER} component={StoreNewOrderScreen} />
      <Stack.Screen name={Routes.STORE_RECEIVE_ORDER} component={StoreReceiveOrderScreen} />
    </Stack.Navigator>
  );
}

export const StoreSuppliersStackNavigator = () => <StoreStack first={Routes.STORE_SUPPLIERS} />;
export const StoreOrdersStackNavigator = () => <StoreStack first={Routes.STORE_ORDERS} />;
