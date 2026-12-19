import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { AUTH_REDIRECT, completeAuthUrl, supabase } from '../src/supabase';

test('signed out, the app opens on Google sign-in', async () => {
  let app: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  expect(JSON.stringify(app!.toJSON())).toContain('Continue with Google');
  await ReactTestRenderer.act(async () => app.unmount());
});

test('a sign-in link only works with a one-time code', async () => {
  const exchange = jest.spyOn(supabase.auth, 'exchangeCodeForSession').mockResolvedValue({ data: {}, error: null } as any);
  const setSession = jest.spyOn(supabase.auth, 'setSession');
  // Tokens in the link would let another app sign someone into an account it controls.
  await completeAuthUrl(`${AUTH_REDIRECT}#access_token=a&refresh_token=b`);
  expect(setSession).not.toHaveBeenCalled();
  expect(exchange).not.toHaveBeenCalled();
  await completeAuthUrl(`${AUTH_REDIRECT}?code=abc`);
  await completeAuthUrl(`${AUTH_REDIRECT}?code=abc`);
  expect(exchange).toHaveBeenCalledTimes(1);
  await expect(completeAuthUrl(`${AUTH_REDIRECT}?error_description=Access+denied`)).rejects.toThrow('Access denied');
});
