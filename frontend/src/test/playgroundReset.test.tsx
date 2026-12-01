import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PlaygroundPage } from '../pages/PlaygroundPage';
import { AuthContext } from '../hooks/useAuth';
import { ToastProvider } from '../hooks/useToast';
import { gatewayApi } from '../services/gateway-api';
import { modelApi } from '../services/model-api';
import { privacyApi } from '../services/privacy-api';

vi.mock('../services/gateway-api');
vi.mock('../services/model-api');
vi.mock('../services/privacy-api');

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });

const mockAdminUser = {
  id: 'usr_admin',
  organizationId: 'org_alpha',
  email: 'admin@enterprise.internal',
  displayName: 'Admin User',
  role: 'ORGANIZATION_ADMIN' as const,
  status: 'ACTIVE' as const,
  permissions: ['*'],
  type: 'USER' as const,
};

function renderPlayground(queryClient: QueryClient) {
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthContext.Provider
          value={{
            user: mockAdminUser,
            isAuthenticated: true,
            isLoading: false,
            login: vi.fn(),
            logout: vi.fn(),
            register: vi.fn(),
            hasPermission: () => true,
            isAdmin: true,
            isAuditor: false,
          }}
        >
          <MemoryRouter>
            <PlaygroundPage />
          </MemoryRouter>
        </AuthContext.Provider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('PlaygroundPage State Reset & Stale Response Protection', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    queryClient = createTestQueryClient();
    (modelApi.listModels as any).mockResolvedValue([
      {
        modelId: 'gemini-3.5-flash-lite',
        provider: 'gemini',
        enabled: true,
        isDefault: true,
        maxTokens: 4096,
        contextWindow: 128000,
      },
    ]);
  });

  it('clears previous ALLOW preview & answer on new BLOCK submission and clears BLOCKED on next ALLOW', async () => {
    (privacyApi.scan as any)
      .mockResolvedValueOnce({
        action: 'ALLOW',
        findings: [],
        sanitizedMessages: [{ role: 'user', content: 'Hello safe prompt' }],
      })
      .mockResolvedValueOnce({
        action: 'BLOCK',
        findings: [{ category: 'CREDENTIAL_ASSIGNMENT', severity: 'HIGH' }],
        sanitizedMessages: [{ role: 'user', content: 'Check [CREDENTIAL_1]' }],
      });

    let resolveSecondSubmit!: (value: any) => void;
    (gatewayApi.submitRequest as any)
      .mockResolvedValueOnce({
        requestId: 'req_allow_1',
        status: 'COMPLETED',
        traceId: 'trace_allow_1',
        modelSelected: 'gemini-3.5-flash-lite',
        sanitizedResult: 'Safe answer 1',
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSecondSubmit = resolve;
          })
      )
      .mockResolvedValueOnce({
        requestId: 'req_allow_2',
        status: 'COMPLETED',
        traceId: 'trace_allow_2',
        modelSelected: 'gemini-3.5-flash-lite',
        sanitizedResult: 'Safe answer 2',
      });

    (gatewayApi.getRequestById as any)
      .mockResolvedValueOnce({
        id: 'req_allow_1',
        status: 'COMPLETED',
        traceId: 'trace_allow_1',
        modelSelected: 'gemini-3.5-flash-lite',
        sanitizedResult: 'Safe answer 1',
        privacyAction: 'ALLOW',
        policyDecision: 'ALLOW',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .mockResolvedValueOnce({
        id: 'req_block_1',
        status: 'BLOCKED',
        traceId: 'trace_block_1',
        modelSelected: 'gemini-3.5-flash-lite',
        sanitizedResult: null,
        errorMessage: 'Blocked due to CREDENTIAL_ASSIGNMENT',
        privacyAction: 'BLOCK',
        policyDecision: 'DENY',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .mockResolvedValueOnce({
        id: 'req_allow_2',
        status: 'COMPLETED',
        traceId: 'trace_allow_2',
        modelSelected: 'gemini-3.5-flash-lite',
        sanitizedResult: 'Safe answer 2',
        privacyAction: 'ALLOW',
        policyDecision: 'ALLOW',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

    renderPlayground(queryClient);

    const textarea = screen.getByPlaceholderText(/Ask a question/i);
    fireEvent.change(textarea, { target: { value: 'Hello safe prompt' } });

    // Step 1: Preflight ALLOW + Submit normal prompt -> COMPLETED
    fireEvent.click(screen.getByRole('button', { name: /Preview Masking/i }));
    await waitFor(() => {
      expect(screen.getByText('Action: ALLOW')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Execute Request/i }));
    await waitFor(() => {
      expect(screen.getByText('Safe answer 1')).toBeInTheDocument();
    });

    // Step 2: Edit prompt to fictional credential -> old ALLOW preview disappears immediately
    fireEvent.change(textarea, { target: { value: 'Check config: api_key="sk_test_0000000000000000"' } });
    expect(screen.queryByText('Action: ALLOW')).not.toBeInTheDocument();

    // Run new preflight scan -> BLOCK + CREDENTIAL_ASSIGNMENT
    fireEvent.click(screen.getByRole('button', { name: /Preview Masking/i }));
    await waitFor(() => {
      expect(screen.getByText('Action: BLOCK')).toBeInTheDocument();
      expect(screen.getByText('CREDENTIAL_ASSIGNMENT')).toBeInTheDocument();
    });

    // Step 3: Submit second request -> old Safe answer 1 AND old BLOCK preview clear immediately while loading
    fireEvent.click(screen.getByRole('button', { name: /Execute Request/i }));
    expect(screen.queryByText('Safe answer 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Action: BLOCK')).not.toBeInTheDocument();
    expect(screen.getByText(/Evaluating governance rules and generating response/i)).toBeInTheDocument();

    // Step 4 & 5: Resolve second request -> BLOCKED
    resolveSecondSubmit({
      requestId: 'req_block_1',
      status: 'BLOCKED',
      traceId: 'trace_block_1',
      modelSelected: 'gemini-3.5-flash-lite',
    });
    await waitFor(
      () => {
        expect(screen.getAllByText(/Blocked due to CREDENTIAL_ASSIGNMENT/i).length).toBeGreaterThan(0);
      },
      { timeout: 4000 }
    );

    // Step 6 & 7: Start another normal prompt -> previous BLOCKED card disappears immediately
    fireEvent.change(textarea, { target: { value: 'Second safe prompt' } });
    fireEvent.click(screen.getByRole('button', { name: /Execute Request/i }));
    expect(screen.queryByText('BLOCKED')).not.toBeInTheDocument();

    await waitFor(
      () => {
        expect(screen.getByText('Safe answer 2')).toBeInTheDocument();
      },
      { timeout: 4000 }
    );
    expect(screen.queryByText('Safe answer 1')).not.toBeInTheDocument();
  });

  it('does not restore previous response when a new submission fails', async () => {
    (gatewayApi.submitRequest as any)
      .mockResolvedValueOnce({
        requestId: 'req_ok_1',
        status: 'COMPLETED',
        traceId: 'trace_ok_1',
        modelSelected: 'gemini-3.5-flash-lite',
        sanitizedResult: 'First answer',
      })
      .mockRejectedValueOnce(new Error('Gateway temporary failure'));

    (gatewayApi.getRequestById as any).mockResolvedValueOnce({
      id: 'req_ok_1',
      status: 'COMPLETED',
      traceId: 'trace_ok_1',
      modelSelected: 'gemini-3.5-flash-lite',
      sanitizedResult: 'First answer',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    renderPlayground(queryClient);

    const textarea = screen.getByPlaceholderText(/Ask a question/i);
    fireEvent.change(textarea, { target: { value: 'First prompt' } });
    fireEvent.click(screen.getByRole('button', { name: /Execute Request/i }));

    await waitFor(
      () => {
        expect(screen.getByText('First answer')).toBeInTheDocument();
      },
      { timeout: 4000 }
    );

    fireEvent.change(textarea, { target: { value: 'Second failing prompt' } });
    fireEvent.click(screen.getByRole('button', { name: /Execute Request/i }));

    await waitFor(
      () => {
        expect(screen.getByText('Gateway temporary failure')).toBeInTheDocument();
      },
      { timeout: 4000 }
    );
    expect(screen.queryByText('First answer')).not.toBeInTheDocument();
    expect(sessionStorage.getItem('aegis_playground_last_request')).toBeNull();
  });

  it('ignores stale preflight scan responses when a newer scan or edit occurs', async () => {
    let resolveSlowScan!: (val: any) => void;
    (privacyApi.scan as any).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSlowScan = resolve;
        })
    );

    renderPlayground(queryClient);

    const textarea = screen.getByPlaceholderText(/Ask a question/i);
    fireEvent.change(textarea, { target: { value: 'Prompt A' } });
    fireEvent.click(screen.getByRole('button', { name: /Preview Masking/i }));

    expect(screen.getByText(/Scanning prompt for sensitive data/i)).toBeInTheDocument();

    // User edits prompt before slow scan resolves
    fireEvent.change(textarea, { target: { value: 'Prompt B' } });

    resolveSlowScan({
      action: 'BLOCK',
      findings: [{ category: 'EMAIL', severity: 'MEDIUM' }],
      sanitizedMessages: [{ role: 'user', content: 'Stale' }],
    });

    await waitFor(() => {
      expect(screen.queryByText(/Scanning prompt for sensitive data/i)).not.toBeInTheDocument();
    });
    expect(screen.queryByText('Action: BLOCK')).not.toBeInTheDocument();
  });
});
