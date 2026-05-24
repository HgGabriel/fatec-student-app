// Setup global __ExpoImportMetaRegistry before any imports
global.__ExpoImportMetaRegistry = new Map();

// Polyfill global structuredClone to bypass Expo's lazy getter triggering CJS imports outside Jest scope.
// ⚠️ WARNING: This simple JSON-based implementation only works for JSON-serializable structures.
// It will not correctly clone complex objects like Dates, Maps, Sets, or functions.
if (typeof global.structuredClone === 'undefined' || Object.getOwnPropertyDescriptor(global, 'structuredClone')?.get) {
  Object.defineProperty(global, 'structuredClone', {
    value: (val) => {
      if (val === undefined) return undefined;
      return JSON.parse(JSON.stringify(val));
    },
    writable: true,
    configurable: true,
    enumerable: true
  });
}


// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
}));

// Mock axios with proper instance
const mockAxiosInstance = {
  defaults: {
    headers: {
      common: {},
    },
  },
  post: jest.fn(),
  get: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  interceptors: {
    request: {
      use: jest.fn((success, error) => {}),
    },
    response: {
      use: jest.fn((success, error) => {}),
    },
  },
};

jest.mock('axios', () => ({
  create: jest.fn(() => mockAxiosInstance),
  default: {
    create: jest.fn(() => mockAxiosInstance),
  },
}));

// Silence console errors during tests
global.console = {
  ...console,
  error: jest.fn(),
  warn: jest.fn(),
};

// Mock NetInfo
jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn(() => Promise.resolve({ isConnected: true })),
  addEventListener: jest.fn((callback) => {
    // Invoke immediately to set initial mock state
    callback({ isConnected: true });
    return () => {};
  }),
}));
