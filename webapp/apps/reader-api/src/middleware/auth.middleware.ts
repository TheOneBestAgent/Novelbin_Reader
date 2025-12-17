import { Request, Response, NextFunction } from 'express';
import { AuthService, JwtPayload } from '../services/auth.service';
import { createErrorResponse } from '@reader-suite/api-contracts';

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

const authService = new AuthService();

/**
 * Authentication middleware
 * Verifies JWT token and attaches user info to request
 */
export const authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json(createErrorResponse('NO_TOKEN', 'Authorization token is required'));
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = authService.verifyToken(token);
    if (!decoded) {
      res.status(401).json(createErrorResponse('INVALID_TOKEN', 'Invalid or expired token'));
      return;
    }

    // Attach user info to request
    req.user = decoded;
    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);
    res.status(500).json(createErrorResponse('AUTH_ERROR', 'Authentication error'));
  }
};

/**
 * Authorization middleware - check if user has required role
 */
export const authorize = (requiredRole: 'user' | 'admin') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json(createErrorResponse('NOT_AUTHENTICATED', 'Authentication required'));
      return;
    }

    // Admin can access everything
    if (req.user.role === 'admin') {
      next();
      return;
    }

    // Check role hierarchy
    const roleHierarchy = { user: 1, admin: 2 };
    const userRoleLevel = roleHierarchy[req.user.role];
    const requiredRoleLevel = roleHierarchy[requiredRole];

    if (userRoleLevel < requiredRoleLevel) {
      res.status(403).json(createErrorResponse('INSUFFICIENT_PERMISSIONS', 'Insufficient permissions'));
      return;
    }

    next();
  };
};

/**
 * Optional authentication middleware
 * Sets req.user if token is provided, but doesn't require it
 */
export const optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = authService.verifyToken(token);
      
      if (decoded) {
        req.user = decoded;
      }
    }
    
    next();
  } catch (error) {
    // Continue without authentication if token is invalid
    next();
  }
};

/**
 * Rate limiting middleware per user
 */
const userRequestCounts = new Map<string, { count: number; resetTime: number }>();

export const userRateLimit = (maxRequests: number = 100, windowMs: number = 15 * 60 * 1000) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const userId = req.user?.userId || req.ip;
    const now = Date.now();
    
    // Clean up expired entries
    for (const [key, value] of userRequestCounts.entries()) {
      if (value.resetTime < now) {
        userRequestCounts.delete(key);
      }
    }
    
    const userLimit = userRequestCounts.get(userId);
    
    if (!userLimit || userLimit.resetTime < now) {
      // First request or window has reset
      userRequestCounts.set(userId, {
        count: 1,
        resetTime: now + windowMs
      });
      next();
      return;
    }
    
    if (userLimit.count >= maxRequests) {
      res.status(429).json(createErrorResponse(
        'RATE_LIMIT_EXCEEDED', 
        `Too many requests. Try again in ${Math.ceil((userLimit.resetTime - now) / 1000)} seconds.`,
        { resetTime: new Date(userLimit.resetTime).toISOString() }
      ));
      return;
    }
    
    // Increment counter
    userLimit.count++;
    next();
  };
};

/**
 * Security middleware for sensitive operations
 */
export const requireRecentAuth = (maxAge: number = 15 * 60 * 1000) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json(createErrorResponse('NOT_AUTHENTICATED', 'Authentication required'));
      return;
    }
    
    // Check if token was issued recently enough
    const tokenAge = Date.now() / 1000 - req.user.iat;
    if (tokenAge > maxAge / 1000) {
      res.status(401).json(createErrorResponse(
        'TOKEN_TOO_OLD', 
        'Please re-authenticate for this operation'
      ));
      return;
    }
    
    next();
  };
};

/**
 * Validate user ownership of resource
 */
export const validateOwnership = (getResourceUserId: (req: Request) => string | null) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json(createErrorResponse('NOT_AUTHENTICATED', 'Authentication required'));
      return;
    }
    
    // Admin can access everything
    if (req.user.role === 'admin') {
      next();
      return;
    }
    
    const resourceUserId = getResourceUserId(req);
    if (!resourceUserId) {
      res.status(404).json(createErrorResponse('RESOURCE_NOT_FOUND', 'Resource not found'));
      return;
    }
    
    if (resourceUserId !== req.user.userId) {
      res.status(403).json(createErrorResponse('ACCESS_DENIED', 'Access denied'));
      return;
    }
    
    next();
  };
};