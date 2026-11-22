import { useColorScheme } from 'react-native';

const light = {
  bg: '#F5F5FA',
  surface: '#FFFFFF',
  text: '#1E1E32',
  muted: '#6B6B85',
  border: '#28283C',
  thinLine: '#C4C4D6',
  given: '#E6E6F0',
  givenText: '#323250',
  userText: '#3D5AFE',
  wrongText: '#C81E1E',
  wrongBg: '#FFE6E6',
  peerBg: '#ECEEFB',
  sameBg: '#D6DCFF',
  selectedBg: '#B9C3FF',
  solvedBg: '#DCFFDC',
  accent: '#46466E',
  accentText: '#FFFFFF',
  chip: '#E3E3EF',
};

const dark: typeof light = {
  bg: '#121220',
  surface: '#1C1C2E',
  text: '#ECECF5',
  muted: '#9A9AB5',
  border: '#8C8CB0',
  thinLine: '#3A3A55',
  given: '#26263C',
  givenText: '#E0E0F0',
  userText: '#8C9EFF',
  wrongText: '#FF6B6B',
  wrongBg: '#4A2028',
  peerBg: '#272744',
  sameBg: '#2F3560',
  selectedBg: '#3D4A90',
  solvedBg: '#1F3D2A',
  accent: '#5C5CA0',
  accentText: '#FFFFFF',
  chip: '#2A2A42',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
