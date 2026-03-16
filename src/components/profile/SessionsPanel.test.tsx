import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import SessionsPanel from '@/components/profile/SessionsPanel';
import type { Session } from '@/lib/api/sessionsApi';

describe('SessionsPanel', () => {
    const mockSessions: Session[] = [
        {
            id: '01TESTSESSIONID00000000000001',
            ip_address: '127.0.0.1',
            user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            last_seen_at: '2026-03-16T12:00:00Z',
            created_at: '2026-03-16T10:00:00Z',
            expires_at: '2026-03-16T14:00:00Z',
            revoked_at: null,
            is_current: true,
        },
        {
            id: '01TESTSESSIONID00000000000002',
            ip_address: '192.168.1.1',
            user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
            last_seen_at: '2026-03-15T12:00:00Z',
            created_at: '2026-03-15T10:00:00Z',
            expires_at: '2026-03-22T10:00:00Z',
            revoked_at: null,
            is_current: false,
        },
    ];

    const defaultProps = {
        sessions: mockSessions,
        isLoading: false,
        isRefreshing: false,
        revokingSessionId: null,
        isRevokingOthers: false,
        isRevokingAll: false,
        onRefresh: vi.fn(),
        onRevokeSession: vi.fn(),
        onRevokeOthers: vi.fn(),
        onRevokeAll: vi.fn(),
    };

    vi.mock('react-i18next', () => ({
        useTranslation: () => ({
            t: (key: string) => key,
        }),
    }));

    it('renders the sessions list correctly', () => {
        render(<SessionsPanel {...defaultProps} />);

        expect(screen.getByText('sessions.title')).toBeDefined();
        expect(screen.getByText('Google Chrome')).toBeDefined();
        // The iPhone UA isn't in the simplified parser, it should fallback or show part of UA
        // Actually, our parser in SessionsPanel.tsx has:
        // if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
        expect(screen.getByText('Safari')).toBeDefined();
        expect(screen.getByText('sessions.current')).toBeDefined();
    });

    it('calls onRefresh when refresh button is clicked', () => {
        render(<SessionsPanel {...defaultProps} />);
        
        fireEvent.click(screen.getByText('sessions.actions.refresh'));
        expect(defaultProps.onRefresh).toHaveBeenCalledOnce();
    });

    it('calls onRevokeSession when revoke button is clicked for a specific session', () => {
        render(<SessionsPanel {...defaultProps} />);
        
        const revokeButtons = screen.getAllByText('sessions.actions.revoke');
        // Only one should be visible (for the non-current session)
        expect(revokeButtons).toHaveLength(1);
        
        fireEvent.click(revokeButtons[0]);
        expect(defaultProps.onRevokeSession).toHaveBeenCalledWith('01TESTSESSIONID00000000000002');
    });

    it('calls onRevokeOthers when revoke others button is clicked', () => {
        render(<SessionsPanel {...defaultProps} />);
        
        fireEvent.click(screen.getByText('sessions.actions.revokeOthers'));
        expect(defaultProps.onRevokeOthers).toHaveBeenCalledOnce();
    });

    it('calls onRevokeAll when revoke all button is clicked', () => {
        render(<SessionsPanel {...defaultProps} />);
        
        fireEvent.click(screen.getByText('sessions.actions.revokeAll'));
        expect(defaultProps.onRevokeAll).toHaveBeenCalledOnce();
    });

    it('shows loading state when isLoading is true', () => {
        render(<SessionsPanel {...defaultProps} isLoading={true} />);
        expect(screen.getByTestId('sessions-loader')).toBeDefined();
    });

    it('states no sessions when the list is empty', () => {
        render(<SessionsPanel {...defaultProps} sessions={[]} />);
        expect(screen.getByText('sessions.noSessions')).toBeDefined();
    });
});
