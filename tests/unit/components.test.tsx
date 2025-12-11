import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ToastProvider, useToast } from '@/app/components/Toast';

// Test component that uses toast
function TestComponent() {
  const toast = useToast();
  
  return (
    <div>
      <button onClick={() => toast.success('Success message')}>
        Show Success
      </button>
      <button onClick={() => toast.error('Error message')}>
        Show Error
      </button>
      <button onClick={() => toast.warning('Warning message')}>
        Show Warning
      </button>
      <button onClick={() => toast.info('Info message')}>
        Show Info
      </button>
    </div>
  );
}

describe('Toast Notifications', () => {
  beforeEach(() => {
    // Clear any existing toasts
    document.body.innerHTML = '';
  });
  
  it('should render toast provider', () => {
    render(
      <ToastProvider>
        <div>Test</div>
      </ToastProvider>
    );
    
    expect(screen.getByText('Test')).toBeInTheDocument();
  });
  
  it('should show success toast', async () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );
    
    const successButton = screen.getByText('Show Success');
    fireEvent.click(successButton);
    
    await waitFor(() => {
      expect(screen.getByText('Success message')).toBeInTheDocument();
    });
  });
  
  it('should show error toast', async () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );
    
    const errorButton = screen.getByText('Show Error');
    fireEvent.click(errorButton);
    
    await waitFor(() => {
      expect(screen.getByText('Error message')).toBeInTheDocument();
    });
  });
  
  it('should show warning toast', async () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );
    
    const warningButton = screen.getByText('Show Warning');
    fireEvent.click(warningButton);
    
    await waitFor(() => {
      expect(screen.getByText('Warning message')).toBeInTheDocument();
    });
  });
  
  it('should show info toast', async () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );
    
    const infoButton = screen.getByText('Show Info');
    fireEvent.click(infoButton);
    
    await waitFor(() => {
      expect(screen.getByText('Info message')).toBeInTheDocument();
    });
  });
  
  it('should throw error when useToast is used outside provider', () => {
    // Suppress console.error for this test
    const originalError = console.error;
    console.error = () => {};
    
    expect(() => {
      render(<TestComponent />);
    }).toThrow('useToast must be used within ToastProvider');
    
    console.error = originalError;
  });
});
