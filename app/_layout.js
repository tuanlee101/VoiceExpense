import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useAppTheme } from '../src/theme';

function RootLayout() {
  const { colors, isDark } = useAppTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.primary,
          headerTitleStyle: { fontWeight: '600', fontSize: 18 },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="add-transaction" options={{ title: 'Xác nhận', presentation: 'modal' }} />
        <Stack.Screen name="edit-transaction" options={{ title: 'Chỉnh sửa giao dịch', presentation: 'modal' }} />
        <Stack.Screen name="all-transactions" options={{ title: 'Lịch sử giao dịch' }} />
        <Stack.Screen name="monthly-report" options={{ title: 'Báo cáo tháng' }} />
        <Stack.Screen name="accounts" options={{ title: 'Tài khoản' }} />
        <Stack.Screen name="budgets" options={{ title: 'Quản lý ngân sách' }} />
        <Stack.Screen name="categories" options={{ title: 'Danh mục thu chi' }} />
        <Stack.Screen name="export-data" options={{ title: 'Xuất dữ liệu' }} />
        <Stack.Screen name="transaction/[id]" options={{ title: 'Chi tiết' }} />
      </Stack>
    </>
  );
}

export default function Layout() {
  return (
    <ThemeProvider>
      <RootLayout />
    </ThemeProvider>
  );
}
