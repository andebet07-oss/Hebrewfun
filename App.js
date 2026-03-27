/**
 * App.js – Root of "עברית בצעדים" (Hebrew Step-by-Step)
 *
 * Sets up:
 *  - AppProvider (global state)
 *  - React Navigation stack
 *  - HomeScreen → LessonScreen
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator }  from '@react-navigation/stack';
import { StatusBar }             from 'expo-status-bar';

import { AppProvider } from './src/context/AppContext';
import HomeScreen      from './src/screens/HomeScreen';
import LessonScreen    from './src/screens/LessonScreen';
import { COLORS }      from './src/theme';

const Stack = createStackNavigator();

export default function App() {
  return (
    <AppProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerStyle:     { backgroundColor: COLORS.family },
            headerTintColor: '#FFFFFF',
            headerTitleStyle:{ fontWeight: '900', fontSize: 22 },
            cardStyle:       { backgroundColor: COLORS.background },
          }}
        >
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ headerShown: false }} // HomeScreen has its own header
          />
          <Stack.Screen
            name="Lesson"
            component={LessonScreen}
            options={{ title: 'שיעור · ትምህርት' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </AppProvider>
  );
}
