import 'dotenv/config';
export const baseUrl = (process.env.BASE_URL || 'http://localhost:8083').replace(/\/$/, '');
export const headless = process.env.HEADLESS !== 'false';
export const adminUsername = process.env.ADMIN_USERNAME || '';
export const adminPassword = process.env.ADMIN_PASSWORD || '';
