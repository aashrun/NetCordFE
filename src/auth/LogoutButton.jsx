import { forwardRef } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { Button } from '../components/ui/button.jsx';
import { isAuth0Configured } from './auth0Settings.js';

const LogoutButton = forwardRef(function LogoutButton({ children = 'Log out', onClick, ...props }, ref) {
  if (!isAuth0Configured) {
    return (
      <Button ref={ref} variant="outline" onClick={onClick} {...props}>
        {children}
      </Button>
    );
  }

  return <Auth0LogoutButton ref={ref} onClick={onClick} {...props}>{children}</Auth0LogoutButton>;
});

const Auth0LogoutButton = forwardRef(function Auth0LogoutButton({ children, onClick, ...props }, ref) {
  const { logout } = useAuth0();

  const handleLogout = async (event) => {
    onClick?.(event);
    if (event?.defaultPrevented) return;

    try {
      await logout({ openUrl: false });
    } catch (error) {
      console.warn('Auth0 local logout failed:', error);
    }

    window.location.replace('/login');
  };

  return (
    <Button ref={ref} variant="outline" onClick={handleLogout} {...props}>
      {children}
    </Button>
  );
});

export default LogoutButton;
