import {
  passwordSchema,
  simplePasswordSchema,
  loginSchema,
  loginResponseSchema,
  registerSchema,
  simpleRegisterSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  refreshTokenSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  oauthCallbackSchema,
  oauthProviderSchema,
  twoFactorSetupSchema,
  twoFactorVerifySchema,
  twoFactorLoginSchema,
} from '../schemas/auth.schema';

describe('Auth Schemas', () => {
  // ============================================
  // passwordSchema Tests
  // ============================================
  describe('passwordSchema', () => {
    it('should accept valid strong password', () => {
      const validPasswords = ['Password1!', 'MySecure@Pass123', 'Test#1234Abc', 'Complex!Pass99'];

      validPasswords.forEach((password) => {
        const result = passwordSchema.safeParse(password);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(password);
        }
      });
    });

    it('should reject password shorter than 8 characters', () => {
      const result = passwordSchema.safeParse('Pass1!');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Password must be at least 8 characters');
      }
    });

    it('should reject password longer than 128 characters', () => {
      const longPassword = 'Aa1!' + 'a'.repeat(125);
      const result = passwordSchema.safeParse(longPassword);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Password must be at most 128 characters');
      }
    });

    it('should reject password without lowercase letter', () => {
      const result = passwordSchema.safeParse('PASSWORD1!');
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Password must contain at least one lowercase letter');
      }
    });

    it('should reject password without uppercase letter', () => {
      const result = passwordSchema.safeParse('password1!');
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Password must contain at least one uppercase letter');
      }
    });

    it('should reject password without number', () => {
      const result = passwordSchema.safeParse('Password!');
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Password must contain at least one number');
      }
    });

    it('should reject password without special character', () => {
      const result = passwordSchema.safeParse('Password1');
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Password must contain at least one special character');
      }
    });
  });

  // ============================================
  // simplePasswordSchema Tests
  // ============================================
  describe('simplePasswordSchema', () => {
    it('should accept simple password of 6+ characters', () => {
      const result = simplePasswordSchema.safeParse('simple');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('simple');
      }
    });

    it('should reject password shorter than 6 characters', () => {
      const result = simplePasswordSchema.safeParse('short');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Password must be at least 6 characters');
      }
    });

    it('should reject password longer than 128 characters', () => {
      const longPassword = 'a'.repeat(129);
      const result = simplePasswordSchema.safeParse(longPassword);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Password must be at most 128 characters');
      }
    });

    it('should not require special characters', () => {
      const result = simplePasswordSchema.safeParse('simplepassword123');
      expect(result.success).toBe(true);
    });
  });

  // ============================================
  // loginSchema Tests
  // ============================================
  describe('loginSchema', () => {
    it('should accept valid login data', () => {
      const result = loginSchema.safeParse({
        email: 'test@example.com',
        password: 'password123',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
        expect(result.data.password).toBe('password123');
        expect(result.data.rememberMe).toBe(false);
      }
    });

    it('should accept login with rememberMe', () => {
      const result = loginSchema.safeParse({
        email: 'test@example.com',
        password: 'password123',
        rememberMe: true,
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.rememberMe).toBe(true);
      }
    });

    it('should transform email to lowercase', () => {
      const result = loginSchema.safeParse({
        email: 'TEST@EXAMPLE.COM',
        password: 'password123',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
      }
    });

    it('should reject empty password', () => {
      const result = loginSchema.safeParse({
        email: 'test@example.com',
        password: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Password is required');
      }
    });

    it('should reject missing email', () => {
      const result = loginSchema.safeParse({
        password: 'password123',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // loginResponseSchema Tests
  // ============================================
  describe('loginResponseSchema', () => {
    it('should accept valid login response', () => {
      const result = loginResponseSchema.safeParse({
        accessToken: 'jwt.token.here',
        expiresIn: 3600,
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.accessToken).toBe('jwt.token.here');
        expect(result.data.expiresIn).toBe(3600);
        expect(result.data.tokenType).toBe('Bearer');
      }
    });

    it('should accept response with optional refreshToken', () => {
      const result = loginResponseSchema.safeParse({
        accessToken: 'jwt.token.here',
        refreshToken: 'refresh.token.here',
        expiresIn: 3600,
        tokenType: 'Bearer',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.refreshToken).toBe('refresh.token.here');
      }
    });

    it('should reject missing accessToken', () => {
      const result = loginResponseSchema.safeParse({
        expiresIn: 3600,
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid tokenType', () => {
      const result = loginResponseSchema.safeParse({
        accessToken: 'jwt.token.here',
        expiresIn: 3600,
        tokenType: 'Basic',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // registerSchema Tests
  // ============================================
  describe('registerSchema', () => {
    const validRegisterData = {
      email: 'test@example.com',
      password: 'Password1!',
      confirmPassword: 'Password1!',
      firstName: 'John',
      lastName: 'Doe',
      acceptTerms: true as const,
    };

    it('should accept valid registration data', () => {
      const result = registerSchema.safeParse(validRegisterData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
      }
    });

    it('should trim firstName and lastName', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        firstName: '  John  ',
        lastName: '  Doe  ',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
      }
    });

    it('should reject mismatched passwords', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        confirmPassword: 'DifferentPassword1!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const confirmError = result.error.issues.find((i) => i.path.includes('confirmPassword'));
        expect(confirmError?.message).toBe('Passwords do not match');
      }
    });

    it('should reject weak password', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        password: 'weak',
        confirmPassword: 'weak',
      });
      expect(result.success).toBe(false);
    });

    it('should reject when acceptTerms is false', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        acceptTerms: false,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const termsError = result.error.issues.find((i) => i.path.includes('acceptTerms'));
        expect(termsError?.message).toBe('You must accept the terms and conditions');
      }
    });

    it('should reject empty firstName', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        firstName: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('First name is required');
      }
    });

    it('should reject firstName exceeding 100 characters', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        firstName: 'a'.repeat(101),
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('First name must be at most 100 characters');
      }
    });

    it('should reject empty confirmPassword', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        confirmPassword: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Please confirm your password');
      }
    });
  });

  // ============================================
  // simpleRegisterSchema Tests
  // ============================================
  describe('simpleRegisterSchema', () => {
    it('should accept valid simple registration', () => {
      const result = simpleRegisterSchema.safeParse({
        email: 'test@example.com',
        password: 'simple123',
        name: 'John Doe',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
        expect(result.data.name).toBe('John Doe');
      }
    });

    it('should trim name', () => {
      const result = simpleRegisterSchema.safeParse({
        email: 'test@example.com',
        password: 'simple123',
        name: '  John Doe  ',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('John Doe');
      }
    });

    it('should reject empty name', () => {
      const result = simpleRegisterSchema.safeParse({
        email: 'test@example.com',
        password: 'simple123',
        name: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Name is required');
      }
    });

    it('should reject name exceeding 200 characters', () => {
      const result = simpleRegisterSchema.safeParse({
        email: 'test@example.com',
        password: 'simple123',
        name: 'a'.repeat(201),
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Name must be at most 200 characters');
      }
    });
  });

  // ============================================
  // forgotPasswordSchema Tests
  // ============================================
  describe('forgotPasswordSchema', () => {
    it('should accept valid email', () => {
      const result = forgotPasswordSchema.safeParse({
        email: 'test@example.com',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
      }
    });

    it('should transform email to lowercase', () => {
      const result = forgotPasswordSchema.safeParse({
        email: 'TEST@EXAMPLE.COM',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
      }
    });

    it('should reject invalid email', () => {
      const result = forgotPasswordSchema.safeParse({
        email: 'not-an-email',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // resetPasswordSchema Tests
  // ============================================
  describe('resetPasswordSchema', () => {
    it('should accept valid reset password data', () => {
      const result = resetPasswordSchema.safeParse({
        token: 'reset-token-123',
        password: 'NewPassword1!',
        confirmPassword: 'NewPassword1!',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.token).toBe('reset-token-123');
        expect(result.data.password).toBe('NewPassword1!');
      }
    });

    it('should reject empty token', () => {
      const result = resetPasswordSchema.safeParse({
        token: '',
        password: 'NewPassword1!',
        confirmPassword: 'NewPassword1!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Reset token is required');
      }
    });

    it('should reject mismatched passwords', () => {
      const result = resetPasswordSchema.safeParse({
        token: 'reset-token-123',
        password: 'NewPassword1!',
        confirmPassword: 'DifferentPassword1!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const confirmError = result.error.issues.find((i) => i.path.includes('confirmPassword'));
        expect(confirmError?.message).toBe('Passwords do not match');
      }
    });

    it('should reject weak password', () => {
      const result = resetPasswordSchema.safeParse({
        token: 'reset-token-123',
        password: 'weak',
        confirmPassword: 'weak',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // changePasswordSchema Tests
  // ============================================
  describe('changePasswordSchema', () => {
    it('should accept valid change password data', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'OldPassword1!',
        newPassword: 'NewPassword1!',
        confirmNewPassword: 'NewPassword1!',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.currentPassword).toBe('OldPassword1!');
        expect(result.data.newPassword).toBe('NewPassword1!');
      }
    });

    it('should reject empty currentPassword', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: '',
        newPassword: 'NewPassword1!',
        confirmNewPassword: 'NewPassword1!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Current password is required');
      }
    });

    it('should reject mismatched new passwords', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'OldPassword1!',
        newPassword: 'NewPassword1!',
        confirmNewPassword: 'DifferentPassword1!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const confirmError = result.error.issues.find((i) => i.path.includes('confirmNewPassword'));
        expect(confirmError?.message).toBe('Passwords do not match');
      }
    });

    it('should reject when new password equals current password', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'SamePassword1!',
        newPassword: 'SamePassword1!',
        confirmNewPassword: 'SamePassword1!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const newPasswordError = result.error.issues.find((i) => i.path.includes('newPassword'));
        expect(newPasswordError?.message).toBe(
          'New password must be different from current password',
        );
      }
    });

    it('should reject empty confirmNewPassword', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'OldPassword1!',
        newPassword: 'NewPassword1!',
        confirmNewPassword: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Please confirm your new password');
      }
    });
  });

  // ============================================
  // refreshTokenSchema Tests
  // ============================================
  describe('refreshTokenSchema', () => {
    it('should accept valid refresh token', () => {
      const result = refreshTokenSchema.safeParse({
        refreshToken: 'valid-refresh-token',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.refreshToken).toBe('valid-refresh-token');
      }
    });

    it('should reject empty refresh token', () => {
      const result = refreshTokenSchema.safeParse({
        refreshToken: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Refresh token is required');
      }
    });

    it('should reject missing refresh token', () => {
      const result = refreshTokenSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // verifyEmailSchema Tests
  // ============================================
  describe('verifyEmailSchema', () => {
    it('should accept valid verification token', () => {
      const result = verifyEmailSchema.safeParse({
        token: 'verification-token-123',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.token).toBe('verification-token-123');
      }
    });

    it('should reject empty token', () => {
      const result = verifyEmailSchema.safeParse({
        token: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Verification token is required');
      }
    });
  });

  // ============================================
  // resendVerificationSchema Tests
  // ============================================
  describe('resendVerificationSchema', () => {
    it('should accept valid email', () => {
      const result = resendVerificationSchema.safeParse({
        email: 'test@example.com',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
      }
    });

    it('should reject invalid email', () => {
      const result = resendVerificationSchema.safeParse({
        email: 'invalid-email',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // oauthCallbackSchema Tests
  // ============================================
  describe('oauthCallbackSchema', () => {
    it('should accept valid OAuth callback', () => {
      const result = oauthCallbackSchema.safeParse({
        code: 'authorization-code-123',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.code).toBe('authorization-code-123');
      }
    });

    it('should accept OAuth callback with state', () => {
      const result = oauthCallbackSchema.safeParse({
        code: 'authorization-code-123',
        state: 'random-state-string',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.state).toBe('random-state-string');
      }
    });

    it('should reject empty code', () => {
      const result = oauthCallbackSchema.safeParse({
        code: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Authorization code is required');
      }
    });

    it('should reject missing code', () => {
      const result = oauthCallbackSchema.safeParse({
        state: 'some-state',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // oauthProviderSchema Tests
  // ============================================
  describe('oauthProviderSchema', () => {
    it('should accept valid OAuth providers', () => {
      const validProviders = ['google', 'github', 'apple', 'facebook'];

      validProviders.forEach((provider) => {
        const result = oauthProviderSchema.safeParse(provider);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(provider);
        }
      });
    });

    it('should reject invalid OAuth provider', () => {
      const invalidProviders = ['twitter', 'linkedin', 'microsoft', ''];

      invalidProviders.forEach((provider) => {
        const result = oauthProviderSchema.safeParse(provider);
        expect(result.success).toBe(false);
      });
    });
  });

  // ============================================
  // twoFactorSetupSchema Tests
  // ============================================
  describe('twoFactorSetupSchema', () => {
    it('should accept valid 2FA setup data', () => {
      const result = twoFactorSetupSchema.safeParse({
        password: 'userpassword',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.password).toBe('userpassword');
      }
    });

    it('should reject empty password', () => {
      const result = twoFactorSetupSchema.safeParse({
        password: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Password is required to enable 2FA');
      }
    });
  });

  // ============================================
  // twoFactorVerifySchema Tests
  // ============================================
  describe('twoFactorVerifySchema', () => {
    it('should accept valid 6-digit code', () => {
      const result = twoFactorVerifySchema.safeParse({
        code: '123456',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.code).toBe('123456');
      }
    });

    it('should reject code with less than 6 digits', () => {
      const result = twoFactorVerifySchema.safeParse({
        code: '12345',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Verification code must be 6 digits');
      }
    });

    it('should reject code with more than 6 digits', () => {
      const result = twoFactorVerifySchema.safeParse({
        code: '1234567',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Verification code must be 6 digits');
      }
    });

    it('should reject code with non-numeric characters', () => {
      const result = twoFactorVerifySchema.safeParse({
        code: '12345a',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Verification code must contain only numbers');
      }
    });

    it('should reject code with letters', () => {
      const result = twoFactorVerifySchema.safeParse({
        code: 'abcdef',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // twoFactorLoginSchema Tests
  // ============================================
  describe('twoFactorLoginSchema', () => {
    it('should accept login without 2FA code', () => {
      const result = twoFactorLoginSchema.safeParse({
        email: 'test@example.com',
        password: 'password123',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
        expect(result.data.twoFactorCode).toBeUndefined();
      }
    });

    it('should accept login with valid 2FA code', () => {
      const result = twoFactorLoginSchema.safeParse({
        email: 'test@example.com',
        password: 'password123',
        twoFactorCode: '123456',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.twoFactorCode).toBe('123456');
      }
    });

    it('should reject invalid 2FA code format', () => {
      const result = twoFactorLoginSchema.safeParse({
        email: 'test@example.com',
        password: 'password123',
        twoFactorCode: '12345',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Verification code must be 6 digits');
      }
    });

    it('should inherit rememberMe from loginSchema', () => {
      const result = twoFactorLoginSchema.safeParse({
        email: 'test@example.com',
        password: 'password123',
        rememberMe: true,
        twoFactorCode: '123456',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.rememberMe).toBe(true);
      }
    });
  });
});
