import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';
import { t } from '../i18n';

// The confirmation email link opens this screen.
// Supabase adds the login info to the end of the link, after a "#":
//   .../email-confirmed#access_token=...&refresh_token=...&type=signup
// If something went wrong, it adds an error instead:
//   .../email-confirmed#error=...&error_description=Email+link+is+invalid+or+has+expired

export default function EmailConfirmedScreen() {
  const url = Linking.useURL(); // the link that opened the app
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!url) return;

    let isMounted = true;

    (async () => {
      const params = new URLSearchParams(url.split('#')[1] ?? '');

      const error = params.get('error_description');
      if (error) {
        if (isMounted) {
          setErrorMessage(error);
          setStatus('error');
        }
        return;
      }

      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (!access_token || !refresh_token) {
        if (isMounted) {
          setErrorMessage(t('emailConfirmed.missingInfo'));
          setStatus('error');
        }
        return;
      }

      const { error: signInError } = await supabase.auth.setSession({ access_token, refresh_token });
      if (isMounted) {
        if (signInError) {
          setErrorMessage(signInError.message);
          setStatus('error');
        } else {
          setStatus('success');
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [url]);

  if (status === 'loading') {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
        <Text style={styles.body}>{t('emailConfirmed.confirming')}</Text>
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={styles.container}>
        <Text style={styles.emoji}>⚠️</Text>
        <Text style={styles.title}>{t('emailConfirmed.errorTitle')}</Text>
        <Text style={styles.body}>{errorMessage}</Text>
        <Pressable style={styles.button} onPress={() => router.replace('/sign-in')}>
          <Text style={styles.buttonText}>{t('emailConfirmed.backToSignIn')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>✅</Text>
      <Text style={styles.title}>{t('emailConfirmed.successTitle')}</Text>
      <Text style={styles.body}>{t('emailConfirmed.successBody')}</Text>
      <Pressable style={styles.button} onPress={() => router.replace('/')}>
        <Text style={styles.buttonText}>{t('emailConfirmed.getStarted')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#fff' },
  emoji: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 12, textAlign: 'center' },
  body: { fontSize: 16, color: '#555', textAlign: 'center', marginTop: 8, marginBottom: 24 },
  button: { backgroundColor: '#208AEF', paddingVertical: 14, paddingHorizontal: 28, borderRadius: 10 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '600' },
});
