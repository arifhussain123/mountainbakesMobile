import { createDrawerNavigator } from '@react-navigation/drawer';
import { ProfileScreen } from '@/features/profile';
import { DrawerContent } from '../DrawerNavigator/DrawerContent';
import { useDrawerScreenOptions } from '../components';
import { Routes } from '../routes';
import { StoreOrdersStackNavigator, StoreSuppliersStackNavigator } from '../StoreStackNavigator';
import type { StoreDrawerParamList } from '../types';

const Drawer = createDrawerNavigator<StoreDrawerParamList>();

/** The Store keeper's (`store_user`) app: the two Store pages this app has. The rest of the Store is on the website. */
export function StoreDrawerNavigator() {
  const screenOptions = useDrawerScreenOptions();
  return (
    <Drawer.Navigator initialRouteName={Routes.STORE_ORDERS_STACK} screenOptions={screenOptions} drawerContent={(props) => <DrawerContent {...props} />}>
      <Drawer.Screen name={Routes.STORE_SUPPLIERS_STACK} component={StoreSuppliersStackNavigator} />
      <Drawer.Screen name={Routes.STORE_ORDERS_STACK} component={StoreOrdersStackNavigator} />
      <Drawer.Screen name={Routes.PROFILE} component={ProfileScreen} />
    </Drawer.Navigator>
  );
}
