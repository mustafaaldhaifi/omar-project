/** Pass only public Expo values to the installed UI package. */
module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    auth: {
      API_URL: process.env.EXPO_PUBLIC_API_URL,
      WEB_ORIGIN: process.env.EXPO_PUBLIC_WEB_ORIGIN,
      TURNSTILE_SITE_KEY: process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY,
      GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      GOOGLE_IOS_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    },
  },
});
