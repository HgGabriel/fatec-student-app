import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import MensagensScreen from '../mensagens';
import { useConversations } from '@/hooks/useConversations';
import { Conversation } from '@/types/student';

// --- Mocks -----------------------------------------------------------------

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...args: any[]) => mockPush(...args) },
}));

jest.mock('@/lib/topBarContext', () => ({
  useTopBar: jest.fn(),
  useTopBarScrollCallback: () => jest.fn(),
}));

jest.mock('@/hooks/useConversations');
const mockedUseConversations = useConversations as jest.Mock;

// Render FlashList as a simple list so we can assert on item output / empty state.
// Use only React.Fragment (no react-native components) so the NativeWind babel
// transform does not inject an out-of-scope `_ReactNativeCSSInterop` into this factory.
jest.mock('@shopify/flash-list', () => {
  const ReactLocal = require('react');
  const FlashList = ({ data, renderItem, ListEmptyComponent, ListHeaderComponent }: any) => {
    const header =
      typeof ListHeaderComponent === 'function'
        ? ReactLocal.createElement(ListHeaderComponent)
        : ListHeaderComponent || null;
    if (!data || data.length === 0) {
      const empty =
        typeof ListEmptyComponent === 'function'
          ? ReactLocal.createElement(ListEmptyComponent)
          : ListEmptyComponent || null;
      return ReactLocal.createElement(ReactLocal.Fragment, null, header, empty);
    }
    const items = data.map((item: any, index: number) =>
      ReactLocal.createElement(ReactLocal.Fragment, { key: index }, renderItem({ item, index }))
    );
    return ReactLocal.createElement(ReactLocal.Fragment, null, header, ...items);
  };
  return { FlashList };
});

const conversations: Conversation[] = [
  {
    userId: 'prof2',
    userName: 'Prof. Carlos Souza',
    userEmail: 'carlos@fatec.sp.gov.br',
    subjectId: 'subjC',
    subjectName: 'Cálculo I',
    lastMessage: 'Pode remarcar a P2?',
    lastMessageTime: new Date().toISOString(),
    unreadCount: 2,
  },
  {
    userId: 'prof1',
    userName: 'Prof. Ana Silva',
    userEmail: 'ana@fatec.sp.gov.br',
    subjectId: 'subjA',
    subjectName: 'Programação Web',
    lastMessage: '',
    lastMessageTime: null,
    unreadCount: 0,
  },
];

const baseReturn = {
  conversations,
  loading: false,
  error: null,
  refetch: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();
  mockedUseConversations.mockReturnValue(baseReturn);
});

describe('MensagensScreen', () => {
  it('pre-loads every teacher, including subjects with no messages', () => {
    const { getByText } = render(<MensagensScreen />);

    // Both professors appear, even the one with no messages
    expect(getByText('Prof. Carlos Souza')).toBeTruthy();
    expect(getByText('Prof. Ana Silva')).toBeTruthy();

    // Subjects are shown
    expect(getByText('Cálculo I')).toBeTruthy();
    expect(getByText('Programação Web')).toBeTruthy();

    // Conversation with history shows its last message; empty one shows the hint
    expect(getByText('Pode remarcar a P2?')).toBeTruthy();
    expect(getByText('Sem mensagens ainda · toque para conversar')).toBeTruthy();

    // Unread badge for the unread conversation
    expect(getByText('2')).toBeTruthy();
  });

  it('navigates to the thread passing userId, subject and names', () => {
    const { getByText } = render(<MensagensScreen />);

    fireEvent.press(getByText('Prof. Ana Silva'));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(app)/mensagens/[userId]',
      params: {
        userId: 'prof1',
        subject: 'subjA',
        nome: 'Prof. Ana Silva',
        subjectName: 'Programação Web',
      },
    });
  });

  it('shows the empty state when the student has no teachers', () => {
    mockedUseConversations.mockReturnValue({ ...baseReturn, conversations: [] });

    const { getByText } = render(<MensagensScreen />);

    expect(getByText('Nenhum professor')).toBeTruthy();
  });

  it('shows a loading spinner while loading with no data', () => {
    mockedUseConversations.mockReturnValue({ ...baseReturn, conversations: [], loading: true });

    const { UNSAFE_getByType } = render(<MensagensScreen />);
    const { ActivityIndicator } = require('react-native');

    expect(UNSAFE_getByType(ActivityIndicator)).toBeTruthy();
  });
});
