import { Alert, Platform } from 'react-native';

/** Alert that also works on web (react-native-web's Alert is a no-op). */
export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
  } else {
    Alert.alert(title, message);
  }
}

/**
 * Yes/No question that works on web and native.
 * The browser's confirm() only shows OK/Cancel, so on web the Marathi choices are spelled out in the text.
 */
export function confirmAsk(
  title: string,
  message: string,
  okText: string,
  cancelText: string,
  destructive = false,
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(
      window.confirm(`${title}\n\n${message}\n\nOK = ${okText}\nCancel = ${cancelText}`),
    );
  }
  return new Promise((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
        { text: okText, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}
