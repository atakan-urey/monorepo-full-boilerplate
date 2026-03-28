// Common schemas
export {
  idSchema,
  mongoIdSchema,
  emailSchema,
  phoneSchema,
  urlSchema,
  dateSchema,
  booleanQuerySchema,
  paginationSchema,
  sortSchema,
  paginatedQuerySchema,
  searchSchema,
  dateRangeSchema,
  idParamSchema,
  mongoIdParamSchema,
} from './common.schema';

export type {
  IdParam,
  MongoIdParam,
  PaginationParams,
  SortParams,
  PaginatedQueryParams,
  SearchParams,
  DateRangeParams,
} from './common.schema';

// Auth schemas
export {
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
} from './auth.schema';

export type {
  LoginInput,
  LoginResponse,
  RegisterInput,
  SimpleRegisterInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  ChangePasswordInput,
  RefreshTokenInput,
  VerifyEmailInput,
  ResendVerificationInput,
  OAuthCallback,
  OAuthProvider,
  TwoFactorSetupInput,
  TwoFactorVerifyInput,
  TwoFactorLoginInput,
} from './auth.schema';

// User schemas
export {
  userRoleEnum,
  userStatusEnum,
  createUserSchema,
  updateUserSchema,
  adminUpdateUserSchema,
  userProfileSchema,
  userListQuerySchema,
  userByIdSchema,
  updateAvatarSchema,
  bulkUserStatusSchema,
  bulkUserDeleteSchema,
  userSearchSchema,
} from './user.schema';

export type {
  UserRole,
  UserStatus,
  CreateUserInput,
  UpdateUserInput,
  AdminUpdateUserInput,
  UserProfileInput,
  UserListQuery,
  UserByIdParams,
  UpdateAvatarInput,
  BulkUserStatusInput,
  BulkUserDeleteInput,
  UserSearchInput,
} from './user.schema';

// Product schemas
export {
  productStatusEnum,
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
} from './product.schema';

export type {
  ProductStatus,
  CreateProductInput,
  UpdateProductInput,
  ProductQueryInput,
} from './product.schema';
