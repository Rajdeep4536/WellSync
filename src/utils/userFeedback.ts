import { Alert } from 'react-native';

export const showErrorAlert = (message: string, title = 'Something went wrong'): void => {
  Alert.alert(title, message);
};

export const showInfoAlert = (message: string, title = 'Notice'): void => {
  Alert.alert(title, message);
};
