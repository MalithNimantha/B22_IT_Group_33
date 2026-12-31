import 'dotenv/config';
export const baseUrl = (process.env.BASE_URL || 'http://localhost:8083').replace(/\/$/, '');
export const headless = process.env.HEADLESS !== 'false';
