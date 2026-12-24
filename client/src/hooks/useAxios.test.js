import React, { useState } from 'react';
import { renderHook } from '@testing-library/react';
import axios from 'axios';
import Cookies from 'js-cookie';
import { DataContext } from '../context/DataProvider';
import useAxios from './useAxios';

jest.mock('axios', () => ({ create: jest.fn(), post: jest.fn() }));
jest.mock('js-cookie', () => ({ get: jest.fn(), set: jest.fn(), remove: jest.fn() }));

let rejectResponse;
const wrapper = ({ children }) => {
    const token = useState('');
    return <DataContext.Provider value={{ token }}>{children}</DataContext.Provider>;
};

beforeEach(() => {
    jest.clearAllMocks();
    axios.create.mockImplementation(() => ({
        interceptors: { request: { use: jest.fn() }, response: { use: jest.fn((success, failure) => { rejectResponse = failure; }) } },
        request: jest.fn(),
    }));
});

test('client is stable across renders and parallel refreshes share one request', async () => {
    Cookies.get.mockReturnValue('refresh-token');
    axios.post.mockResolvedValue({ data: { accessToken: 'new-access', refreshToken: 'new-refresh' } });
    const { result, rerender } = renderHook(() => useAxios(), { wrapper });
    const client = result.current;
    rerender();
    expect(result.current).toBe(client);
    const tokens = await Promise.all([client.refreshAccessToken(), client.refreshAccessToken()]);
    expect(tokens).toEqual(['new-access', 'new-access']);
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(Cookies.set).toHaveBeenCalledWith('refreshToken', 'new-refresh', expect.any(Object));
});

test('a failed refresh request is not intercepted recursively', async () => {
    renderHook(() => useAxios(), { wrapper });
    const error = { response: { status: 401 }, config: { url: '/refresh' } };
    await expect(rejectResponse(error)).rejects.toBe(error);
    expect(axios.post).not.toHaveBeenCalled();
});
