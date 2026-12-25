import axios from 'axios';
import { useContext, useMemo, useRef } from 'react';
import Cookies from 'js-cookie';
import { DataContext } from '../context/DataProvider';

const baseURL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:4000';

const useAxios = () => {
    const { token: [accessToken, setAccessToken] } = useContext(DataContext);
    const tokenRef = useRef(accessToken);
    tokenRef.current = accessToken;

    return useMemo(() => {
        const client = axios.create({
            baseURL,
            withCredentials: true,
        });
        let refreshing = null;

        client.saveRefreshTokenToCookie = (token) => {
            if (token) Cookies.set('refreshToken', token, {
                expires: 7,
                secure: window.location.protocol === 'https:',
                sameSite: 'Strict',
            });
        };
        client.getRefreshTokenFromCookie = () => Cookies.get('refreshToken');
        client.deleteRefreshTokenFromCookie = () => Cookies.remove('refreshToken');
        client.refreshAccessToken = async () => {
            const token = client.getRefreshTokenFromCookie();
            if (!token) return null;
            if (!refreshing) {
                // Use a separate client so a failed refresh cannot recursively refresh itself.
                refreshing = axios.post(`${baseURL}/refresh`, { refreshToken: token }, { withCredentials: true })
                    .then(({ data }) => {
                        client.saveRefreshTokenToCookie(data.refreshToken);
                        return data.accessToken || null;
                    })
                    .catch(() => {
                        client.deleteRefreshTokenFromCookie();
                        return null;
                    })
                    .finally(() => { refreshing = null; });
            }
            return refreshing;
        };

        client.interceptors.request.use((request) => {
            const method = (request.method || 'get').toLowerCase();
            const publicRead = method === 'get' && /^\/api\/(blog|category)(\/|\?|$)/i.test(request.url || '');
            if (request.data != null && !['get', 'head'].includes(method)) {
                request.headers['Content-Type'] = 'application/json';
            }
            if (!publicRead && request.url !== '/login' && tokenRef.current && !request.headers.Authorization) {
                request.headers.Authorization = `Bearer ${tokenRef.current}`;
            }
            return request;
        });
        client.interceptors.response.use(response => response, async (error) => {
            const request = error.config;
            if (error.response?.status === 401 && request && !request._retry && request.url !== '/login' && request.url !== '/refresh') {
                request._retry = true;
                const token = await client.refreshAccessToken();
                if (token) {
                    tokenRef.current = token;
                    setAccessToken(token);
                    request.headers.Authorization = `Bearer ${token}`;
                    return client.request(request);
                }
                setAccessToken('');
            }
            return Promise.reject(error);
        });
        return client;
    }, [setAccessToken]);
};

export default useAxios;
