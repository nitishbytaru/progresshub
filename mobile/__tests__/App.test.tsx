import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { signInWithGoogle } from '../src/auth';
import { supabase } from '../src/supabase';

test('signed out, the app opens on Google sign-in', async () => {
  let app: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  expect(JSON.stringify(app!.toJSON())).toContain('Continue with Google');
  await ReactTestRenderer.act(async () => app.unmount());
});

test('Google sign-in happens in the app and hands its token to Supabase', async () => {
  const idToken = jest.spyOn(supabase.auth, 'signInWithIdToken').mockResolvedValue({ data: {}, error: null } as any);
  const picker = jest.spyOn(GoogleSignin, 'signIn');
  picker.mockResolvedValueOnce({ type: 'cancelled', data: null });
  await signInWithGoogle();
  expect(idToken).not.toHaveBeenCalled();
  picker.mockResolvedValueOnce({ type: 'success', data: { idToken: 'tok' } } as any);
  await signInWithGoogle();
  expect(idToken).toHaveBeenCalledWith({ provider: 'google', token: 'tok' });
  idToken.mockResolvedValueOnce({ data: {}, error: new Error('rejected') } as any);
  picker.mockResolvedValueOnce({ type: 'success', data: { idToken: 'tok' } } as any);
  await expect(signInWithGoogle()).rejects.toThrow('rejected');
});
