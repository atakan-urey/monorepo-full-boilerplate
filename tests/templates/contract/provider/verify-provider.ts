/**
 * Provider Verification
 *
 * Verifies that the backend API satisfies consumer contracts
 */

import { Verifier, VerifierOptions } from '@pact-foundation/pact';
import path from 'path';

// Provider app setup (import your Express app)
// import { app } from '../src/app';
// import { createServer } from 'http';

describe('Pact Provider Verification', () => {
  // let server: ReturnType<typeof createServer>;
  const providerBaseUrl = process.env.PROVIDER_URL || 'http://localhost:3000';

  // Uncomment to start your own server
  // beforeAll(async () => {
  //   server = createServer(app);
  //   await new Promise<void>((resolve) => server.listen(3000, resolve));
  // });
  //
  // afterAll(async () => {
  //   await new Promise<void>((resolve) => server.close(() => resolve()));
  // });

  it('validates the expectations of all consumers', async () => {
    const options: VerifierOptions = {
      // Provider details
      providerBaseUrl,
      provider: 'UserService',

      // Pact files location
      pactUrls: [path.resolve(__dirname, '../pacts/webapp-userservice.json')],

      // Or use Pact Broker
      // pactBrokerUrl: process.env.PACT_BROKER_URL,
      // pactBrokerToken: process.env.PACT_BROKER_TOKEN,
      // consumerVersionSelectors: [
      //   { mainBranch: true },
      //   { deployedOrReleased: true },
      // ],

      // Provider states handler
      stateHandlers: {
        'user with id 123e4567-e89b-12d3-a456-426614174000 exists': async () => {
          // Set up test data for this state
          // await db.users.create({ id: "123e4567-e89b-12d3-a456-426614174000", ... });
          console.log('Setting up: user exists');
        },

        'user with id non-existent does not exist': async () => {
          // Ensure user doesn't exist
          // await db.users.delete({ id: "non-existent" });
          console.log('Setting up: user does not exist');
        },

        'users exist in the system': async () => {
          // Seed multiple users
          console.log('Setting up: multiple users exist');
        },

        'user with email newuser@example.com does not exist': async () => {
          // Ensure email is available
          console.log('Setting up: email available for registration');
        },
      },

      // Versioning
      providerVersion: process.env.GIT_COMMIT || process.env.GITHUB_SHA || 'local',
      providerVersionBranch: process.env.GIT_BRANCH || process.env.GITHUB_REF_NAME || 'main',

      // Publish results to broker (only in CI)
      publishVerificationResult: process.env.CI === 'true',

      // Logging
      logLevel: 'info',

      // Request filters (add auth headers, etc.)
      requestFilter: (req) => {
        // Add authentication header for protected endpoints
        if (!req.headers['Authorization']) {
          req.headers['Authorization'] = 'Bearer test-token';
        }
        return req;
      },

      // Timeout
      timeout: 30000,
    };

    const verifier = new Verifier(options);

    try {
      const output = await verifier.verifyProvider();
      console.log('Pact verification successful!');
      console.log(output);
    } catch (error) {
      console.error('Pact verification failed:', error);
      throw error;
    }
  });
});

/**
 * Alternative: Programmatic verification for custom setups
 */
export async function verifyPacts() {
  const verifier = new Verifier({
    providerBaseUrl: 'http://localhost:3000',
    pactUrls: [path.resolve(__dirname, '../pacts/*.json')],
    provider: 'UserService',
  });

  return verifier.verifyProvider();
}
