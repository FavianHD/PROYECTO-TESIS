export interface ForgotPasswordRequest {
  dniOrEmail: string;
}

export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
}
