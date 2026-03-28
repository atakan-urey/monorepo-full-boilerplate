/**
 * SVG Mock
 *
 * Mock for SVG imports in tests
 */
const React = require('react');

module.exports = function MockSvg(props) {
  return React.createElement('svg', props);
};
