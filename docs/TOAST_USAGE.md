# Toast Notifications Usage Guide

## Quick Start

The toast notification system is now integrated globally. Use it in any client component:

```typescript
'use client';

import { useToast } from '@/app/components/Toast';

export default function MyComponent() {
  const toast = useToast();

  const handleSuccess = () => {
    toast.success('Payment successful!');
  };

  const handleError = () => {
    toast.error('Something went wrong');
  };

  return (
    <button onClick={handleSuccess}>
      Make Payment
    </button>
  );
}
```

## API Methods

### `toast.success(message: string)`
Shows a green success toast
```typescript
toast.success('Transfer completed successfully');
```

### `toast.error(message: string)`
Shows a red error toast
```typescript
toast.error('Payment failed. Please try again.');
```

### `toast.warning(message: string)`
Shows an orange warning toast
```typescript
toast.warning('Daily limit approaching ₹90,000/₹1,00,000');
```

### `toast.info(message: string)`
Shows a blue informational toast
```typescript
toast.info('Your OTP has been sent to +91 9876543210');
```

### `toast.showToast(message: string, type: 'success' | 'error' | 'info' | 'warning')`
Generic method for custom toast types
```typescript
toast.showToast('Custom message', 'info');
```

## Integration Examples

### In API Route Response Handling
```typescript
const handleTransfer = async () => {
  try {
    const res = await fetch('/api/transfer/quick', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    
    if (res.ok) {
      toast.success('Transfer successful!');
    } else {
      const error = await res.json();
      toast.error(error.error || 'Transfer failed');
    }
  } catch (err) {
    toast.error('Network error. Please try again.');
  }
};
```

### In Form Validation
```typescript
const handleSubmit = (e: FormEvent) => {
  e.preventDefault();
  
  if (!phone) {
    toast.warning('Please enter a phone number');
    return;
  }
  
  if (amount > 100000) {
    toast.error('Amount exceeds daily limit of ₹1,00,000');
    return;
  }
  
  // Process form...
};
```

### In OTP Flow
```typescript
const sendOTP = async () => {
  const res = await fetch('/api/auth/otp/send', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
  
  if (res.ok) {
    toast.success('OTP sent to your phone!');
  } else {
    toast.error('Failed to send OTP. Please try again.');
  }
};
```

## Features

- ✅ Auto-dismisses after 4 seconds
- ✅ Click to dismiss manually
- ✅ Stacks multiple toasts vertically
- ✅ Smooth slide-in animations
- ✅ Dark mode support
- ✅ Mobile responsive
- ✅ Accessible with keyboard support

## Styling

Toasts are styled with CSS modules. Customize colors in `Toast.module.css`:

```css
.success {
  border-left-color: #10b981; /* Green */
}

.error {
  border-left-color: #ef4444; /* Red */
}

.warning {
  border-left-color: #f59e0b; /* Orange */
}

.info {
  border-left-color: #3b82f6; /* Blue */
}
```

## Testing

Add the `ToastExample` component to any page to test:

```typescript
import ToastExample from '@/app/components/ToastExample';

export default function TestPage() {
  return (
    <div>
      <h1>Test Toasts</h1>
      <ToastExample />
    </div>
  );
}
```

## Best Practices

1. **Keep messages short** - Max 1-2 sentences
2. **Use appropriate types** - Success for confirmations, error for failures
3. **Be specific** - "Payment successful" vs "Success"
4. **Include actions when needed** - "OTP sent to +91 9876543210"
5. **Don't spam** - Avoid showing multiple toasts rapidly

## Common Use Cases

### Payment Success
```typescript
toast.success(`₹${amount} transferred to ${recipientName}`);
```

### Session Expired
```typescript
toast.warning('Session expired. Please login again.');
```

### Network Error
```typescript
toast.error('Network error. Check your connection.');
```

### Loading State
```typescript
toast.info('Processing payment...');
```

### Daily Limit Warning
```typescript
toast.warning(`Daily limit: ₹${used}/₹${limit} used`);
```
