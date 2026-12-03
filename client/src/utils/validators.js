export const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());

export const isValidPhone = (phone) =>
  /^[+\d\s()-]{7,20}$/.test(String(phone || '').trim());

export const isValidUrl = (url) => {
  if (!url || !url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const validateRegistrationFields = (values, { requireCategory = false } = {}) => {
  const errors = {};
  if (!values.name || values.name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  }
  if (!isValidEmail(values.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!isValidPhone(values.phone)) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (!values.location || values.location.trim().length < 2) {
    errors.location = 'Location is required.';
  }
  if (requireCategory && !values.category) {
    errors.category = 'Please select a professional category.';
  }
  if (!values.password || values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
};

export const validateLoginFields = (values) => {
  const errors = {};
  if (!values.email || !values.email.trim()) {
    errors.email = 'Email or username is required.';
  }
  if (!values.password || values.password.length < 4) {
    errors.password = 'Password is required.';
  }
  return errors;
};
