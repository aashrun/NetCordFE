import { Moon, Sun } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { useTheme } from './ThemeProvider.jsx';
import { cn } from '../../lib/utils.js';

export function ThemeToggle({ className }) {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Toggle theme"
      className={cn(
        'h-8 w-8 rounded-full bg-transparent text-muted-foreground hover:bg-transparent hover:text-foreground',
        className
      )}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
    </Button>
  );
}
