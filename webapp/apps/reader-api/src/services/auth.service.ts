import jwt from 'jsonwebtoken';
import { User, type UserDocument } from '../models/user.model';
import { logger } from '../logger';
import { env } from '../config/env';
import { createErrorResponse, createSuccessResponse } from '@reader-suite/api-contracts';

export interface JwtPayload {
  userId: string;
  username: string;
  role: 'user' | 'admin';
  iat: number;
  exp: number;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email?: string;
  password: string;
  role?: 'user' | 'admin';
}

export interface AuthResponse {
  user: {
    id: string;
    username: string;
    email?: string;
    role: string;
    preferences: any;
  };
  token: string;
  expiresAt: string;
}

export class AuthService {
  private readonly jwtSecret: string;
  private readonly jwtExpiresIn: string;
  private readonly refreshSecret: string;
  private readonly refreshExpiresIn: string;

  constructor() {
    this.jwtSecret = env.JWT_SECRET;
    this.jwtExpiresIn = '24h';
    this.refreshSecret = `${this.jwtSecret}_refresh`;
    this.refreshExpiresIn = '7d';
    
    if (!this.jwtSecret || this.jwtSecret === 'changeme') {
      throw new Error('JWT_SECRET must be set to a secure value');
    }
  }

  /**
   * Register a new user
   */
  async register(userData: RegisterData): Promise<{ success: boolean; data?: AuthResponse; error?: any }> {
    try {
      // Check if user already exists
      const existingUser = await User.findOne({
        $or: [
          { username: userData.username },
          ...(userData.email ? [{ email: userData.email }] : [])
        ]
      });

      if (existingUser) {
        return {
          success: false,
          error: createErrorResponse('USER_EXISTS', 'Username or email already exists')
        };
      }

      // Create new user
      const user = new User({
        username: userData.username,
        email: userData.email,
        password: userData.password,
        role: userData.role || 'user'
      });

      await user.save();

      // Generate tokens
      const tokens = this.generateTokens(user);

      logger.info(`User registered successfully: ${user.username}`);

      return {
        success: true,
        data: {
          user: {
            id: user._id.toString(),
            username: user.username,
            email: user.email,
            role: user.role,
            preferences: user.preferences
          },
          token: tokens.accessToken,
          expiresAt: tokens.expiresAt
        }
      };
    } catch (error) {
      logger.error('Registration error:', error);
      return {
        success: false,
        error: createErrorResponse('REGISTRATION_FAILED', 'Failed to register user')
      };
    }
  }

  /**
   * Authenticate user login
   */
  async login(credentials: LoginCredentials): Promise<{ success: boolean; data?: AuthResponse; error?: any }> {
    try {
      // Find user by username
      const user = await User.findOne({ 
        username: credentials.username,
        isActive: true 
      });

      if (!user) {
        return {
          success: false,
          error: createErrorResponse('INVALID_CREDENTIALS', 'Invalid username or password')
        };
      }

      // Verify password
      const isPasswordValid = await user.comparePassword(credentials.password);
      if (!isPasswordValid) {
        return {
          success: false,
          error: createErrorResponse('INVALID_CREDENTIALS', 'Invalid username or password')
        };
      }

      // Update last login
      await user.updateLastLogin();

      // Generate tokens
      const tokens = this.generateTokens(user);

      logger.info(`User logged in successfully: ${user.username}`);

      return {
        success: true,
        data: {
          user: {
            id: user._id.toString(),
            username: user.username,
            email: user.email,
            role: user.role,
            preferences: user.preferences
          },
          token: tokens.accessToken,
          expiresAt: tokens.expiresAt
        }
      };
    } catch (error) {
      logger.error('Login error:', error);
      return {
        success: false,
        error: createErrorResponse('LOGIN_FAILED', 'Failed to authenticate user')
      };
    }
  }

  /**
   * Verify JWT token
   */
  verifyToken(token: string): JwtPayload | null {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as JwtPayload;
      return decoded;
    } catch (error) {
      logger.warn('Token verification failed:', error);
      return null;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<{ success: boolean; data?: { token: string; expiresAt: string }; error?: any }> {
    try {
      const decoded = jwt.verify(refreshToken, this.refreshSecret) as { userId: string };
      const user = await User.findById(decoded.userId);

      if (!user || !user.isActive) {
        return {
          success: false,
          error: createErrorResponse('INVALID_REFRESH_TOKEN', 'Invalid refresh token')
        };
      }

      const tokens = this.generateTokens(user);

      return {
        success: true,
        data: {
          token: tokens.accessToken,
          expiresAt: tokens.expiresAt
        }
      };
    } catch (error) {
      logger.error('Refresh token error:', error);
      return {
        success: false,
        error: createErrorResponse('INVALID_REFRESH_TOKEN', 'Invalid refresh token')
      };
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<UserDocument | null> {
    try {
      return await User.findById(userId);
    } catch (error) {
      logger.error('Get user error:', error);
      return null;
    }
  }

  /**
   * Generate access and refresh tokens
   */
  private generateTokens(user: UserDocument): { accessToken: string; refreshToken: string; expiresAt: string } {
    const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
      userId: user._id.toString(),
      username: user.username,
      role: user.role
    };

    const accessToken = jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn
    });

    const refreshToken = jwt.sign(
      { userId: user._id.toString() },
      this.refreshSecret,
      { expiresIn: this.refreshExpiresIn }
    );

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    return { accessToken, refreshToken, expiresAt };
  }

  /**
   * Logout user (invalidate tokens)
   */
  async logout(userId: string): Promise<void> {
    // In a production environment, you would maintain a blacklist of invalidated tokens
    // For now, we'll just log the logout event
    logger.info(`User logged out: ${userId}`);
  }

  /**
   * Change password
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: any }> {
    try {
      const user = await User.findById(userId);
      if (!user) {
        return {
          success: false,
          error: createErrorResponse('USER_NOT_FOUND', 'User not found')
        };
      }

      // Verify current password
      const isCurrentPasswordValid = await user.comparePassword(currentPassword);
      if (!isCurrentPasswordValid) {
        return {
          success: false,
          error: createErrorResponse('INVALID_CURRENT_PASSWORD', 'Current password is incorrect')
        };
      }

      // Update password
      user.password = newPassword;
      await user.save();

      logger.info(`Password changed for user: ${user.username}`);
      return { success: true };
    } catch (error) {
      logger.error('Change password error:', error);
      return {
        success: false,
        error: createErrorResponse('PASSWORD_CHANGE_FAILED', 'Failed to change password')
      };
    }
  }
}