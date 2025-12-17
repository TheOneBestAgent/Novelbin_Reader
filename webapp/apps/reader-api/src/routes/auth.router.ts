import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { AuthService } from '../services/auth.service';
import { authenticate, userRateLimit, requireRecentAuth } from '../middleware/auth.middleware';
import { logger } from '../logger';
import { createErrorResponse } from '@reader-suite/api-contracts';

const router = Router();
const authService = new AuthService();

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', [
  body('username')
    .isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username must be 3-30 characters and contain only letters, numbers, and underscores'),
  body('email')
    .optional()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must be at least 8 characters with uppercase, lowercase, number, and special character'),
  body('role')
    .optional()
    .isIn(['user', 'admin'])
    .withMessage('Role must be either user or admin')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json(createErrorResponse(
        'VALIDATION_ERROR',
        'Invalid input data',
        { errors: errors.array() }
      ));
    }

    const { username, email, password, role } = req.body;

    const result = await authService.register({
      username,
      email,
      password,
      role
    });

    if (!result.success) {
      return res.status(400).json(result.error);
    }

    logger.info(`New user registered: ${username}`);
    res.status(201).json(result.data);
  } catch (error) {
    logger.error('Registration endpoint error:', error);
    res.status(500).json(createErrorResponse('SERVER_ERROR', 'Internal server error'));
  }
});

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 */
router.post('/login', [
  body('username')
    .notEmpty()
    .withMessage('Username is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json(createErrorResponse(
        'VALIDATION_ERROR',
        'Invalid input data',
        { errors: errors.array() }
      ));
    }

    const { username, password } = req.body;

    const result = await authService.login({ username, password });

    if (!result.success) {
      // Don't reveal whether username or password is wrong
      return res.status(401).json(result.error);
    }

    logger.info(`User logged in: ${username}`);
    res.json(result.data);
  } catch (error) {
    logger.error('Login endpoint error:', error);
    res.status(500).json(createErrorResponse('SERVER_ERROR', 'Internal server error'));
  }
});

/**
 * POST /api/auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', [
  body('refreshToken')
    .notEmpty()
    .withMessage('Refresh token is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json(createErrorResponse(
        'VALIDATION_ERROR',
        'Invalid input data',
        { errors: errors.array() }
      ));
    }

    const { refreshToken } = req.body;

    const result = await authService.refreshToken(refreshToken);

    if (!result.success) {
      return res.status(401).json(result.error);
    }

    res.json(result.data);
  } catch (error) {
    logger.error('Refresh endpoint error:', error);
    res.status(500).json(createErrorResponse('SERVER_ERROR', 'Internal server error'));
  }
});

/**
 * GET /api/auth/profile
 * Get current user profile
 */
router.get('/profile', 
  authenticate,
  async (req, res) => {
    try {
      const user = await authService.getUserById(req.user!.userId);
      
      if (!user) {
        return res.status(404).json(createErrorResponse('USER_NOT_FOUND', 'User not found'));
      }

      res.json({
        user: {
          id: user._id.toString(),
          username: user.username,
          email: user.email,
          role: user.role,
          preferences: user.preferences,
          createdAt: user.createdAt,
          lastLoginAt: user.lastLoginAt
        }
      });
    } catch (error) {
      logger.error('Profile endpoint error:', error);
      res.status(500).json(createErrorResponse('SERVER_ERROR', 'Internal server error'));
    }
  }
);

/**
 * PUT /api/auth/profile
 * Update user profile
 */
router.put('/profile',
  authenticate,
  requireRecentAuth(30 * 60 * 1000), // Require re-authentication for profile changes
  [
    body('email')
      .optional()
      .isEmail()
      .withMessage('Please provide a valid email address'),
    body('preferences.theme')
      .optional()
      .isIn(['light', 'dark', 'auto'])
      .withMessage('Theme must be light, dark, or auto'),
    body('preferences.fontSize')
      .optional()
      .isInt({ min: 12, max: 24 })
      .withMessage('Font size must be between 12 and 24'),
    body('preferences.ttsVoice')
      .optional()
      .isString()
      .withMessage('TTS voice must be a string'),
    body('preferences.ttsSpeed')
      .optional()
      .isFloat({ min: 0.5, max: 2.0 })
      .withMessage('TTS speed must be between 0.5 and 2.0')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(createErrorResponse(
          'VALIDATION_ERROR',
          'Invalid input data',
          { errors: errors.array() }
        ));
      }

      const user = await authService.getUserById(req.user!.userId);
      
      if (!user) {
        return res.status(404).json(createErrorResponse('USER_NOT_FOUND', 'User not found'));
      }

      // Update allowed fields
      const { email, preferences } = req.body;
      
      if (email !== undefined) {
        user.email = email;
      }
      
      if (preferences) {
        user.preferences = { ...user.preferences, ...preferences };
      }

      await user.save();

      logger.info(`User profile updated: ${user.username}`);
      res.json({
        user: {
          id: user._id.toString(),
          username: user.username,
          email: user.email,
          role: user.role,
          preferences: user.preferences
        }
      });
    } catch (error) {
      logger.error('Profile update endpoint error:', error);
      res.status(500).json(createErrorResponse('SERVER_ERROR', 'Internal server error'));
    }
  }
);

/**
 * POST /api/auth/change-password
 * Change user password
 */
router.post('/change-password',
  authenticate,
  requireRecentAuth(15 * 60 * 1000), // Require recent authentication for password changes
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .withMessage('New password must be at least 8 characters with uppercase, lowercase, number, and special character')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(createErrorResponse(
          'VALIDATION_ERROR',
          'Invalid input data',
          { errors: errors.array() }
        ));
      }

      const { currentPassword, newPassword } = req.body;

      const result = await authService.changePassword(
        req.user!.userId,
        currentPassword,
        newPassword
      );

      if (!result.success) {
        return res.status(400).json(result.error);
      }

      logger.info(`Password changed for user: ${req.user!.username}`);
      res.json({ message: 'Password changed successfully' });
    } catch (error) {
      logger.error('Change password endpoint error:', error);
      res.status(500).json(createErrorResponse('SERVER_ERROR', 'Internal server error'));
    }
  }
);

/**
 * POST /api/auth/logout
 * Logout user (invalidate session)
 */
router.post('/logout',
  authenticate,
  userRateLimit(10, 60 * 1000), // Limit logout attempts
  async (req, res) => {
    try {
      await authService.logout(req.user!.userId);
      logger.info(`User logged out: ${req.user!.username}`);
      res.json({ message: 'Logged out successfully' });
    } catch (error) {
      logger.error('Logout endpoint error:', error);
      res.status(500).json(createErrorResponse('SERVER_ERROR', 'Internal server error'));
    }
  }
);

/**
 * DELETE /api/auth/account
 * Delete user account
 */
router.delete('/account',
  authenticate,
  requireRecentAuth(5 * 60 * 1000), // Require very recent authentication
  [
    body('password')
      .notEmpty()
      .withMessage('Password confirmation is required'),
    body('confirmDelete')
      .equals('DELETE')
      .withMessage('Must type DELETE to confirm account deletion')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json(createErrorResponse(
          'VALIDATION_ERROR',
          'Invalid input data',
          { errors: errors.array() }
        ));
      }

      const { password } = req.body;
      const user = await authService.getUserById(req.user!.userId);
      
      if (!user) {
        return res.status(404).json(createErrorResponse('USER_NOT_FOUND', 'User not found'));
      }

      // Verify password before deletion
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        return res.status(401).json(createErrorResponse('INVALID_PASSWORD', 'Invalid password'));
      }

      // Soft delete - deactivate account
      user.isActive = false;
      await user.save();

      logger.warn(`User account deactivated: ${user.username}`);
      res.json({ message: 'Account deleted successfully' });
    } catch (error) {
      logger.error('Account deletion endpoint error:', error);
      res.status(500).json(createErrorResponse('SERVER_ERROR', 'Internal server error'));
    }
  }
);

export { router as authRouter };