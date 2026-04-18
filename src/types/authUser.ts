export type AuthUser = {
  uid: string;
  name: string | null;
  email: string | null;
  emailVerified: boolean;
  /** True if this account uses Firebase email/password provider */
  isPasswordProvider: boolean;
};
