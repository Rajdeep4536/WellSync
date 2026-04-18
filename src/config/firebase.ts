export const firebaseConfig = {
  googleWebClientId: '297504187965-n93eprntoejdoido9aj7gr74ceprlq8p.apps.googleusercontent.com',
};

export const hasValidGoogleWebClientId = (): boolean =>
  !!firebaseConfig.googleWebClientId &&
  !firebaseConfig.googleWebClientId.startsWith('YOUR_');
