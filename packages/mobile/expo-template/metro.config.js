const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../../..');

const config = getDefaultConfig(projectRoot);

// Monorepo: Watch shared packages for live changes
config.watchFolders = [
  path.resolve(monorepoRoot, 'packages/shared/mobile'),
  path.resolve(monorepoRoot, 'packages/shared/types'),
  path.resolve(monorepoRoot, 'packages/shared/utils'),
  path.resolve(monorepoRoot, 'packages/shared/validation'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Monorepo: Resolve modules from project and root node_modules
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Singleton resolver: Prevent duplicate React/RN instances from pnpm symlinks.
// Only whitelist packages that use React Context and must be singletons.
// Do NOT add packages with Node.js conditional exports (e.g. axios) here.
const SINGLETON_PACKAGES = [
  'react',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  'react-native',
  'react-native-reanimated',
  'react-native-safe-area-context',
  'react-native-screens',
  '@react-navigation/native',
  'expo',
  'expo-router',
];

const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (SINGLETON_PACKAGES.some((pkg) => moduleName === pkg || moduleName.startsWith(pkg + '/'))) {
    return {
      filePath: require.resolve(moduleName, { paths: [projectRoot] }),
      type: 'sourceFile',
    };
  }

  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: './global.css' });
