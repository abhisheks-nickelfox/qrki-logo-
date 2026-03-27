/**
 * AuthMiddleware
 * 
 * Middleware for JWT authentication and role-based access control.
 */

const jwt = require('jsonwebtoken');

class AuthMiddleware {
  constructor(jwtSecret = 'your-secret-key-change-in-production', userModel = null) {
    this.jwtSecret = jwtSecret;
    this.userModel = userModel;
  }

  /**
   * Authenticate request using JWT token
   */
  authenticate() {
    return async (req, res, next) => {
      try {
        // Get token from header
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
          return res.status(401).json({ 
            success: false,
            error: 'No token provided' 
          });
        }

        const token = authHeader.substring(7);

        // Verify token
        const decoded = jwt.verify(token, this.jwtSecret);

        // If userModel is provided, get fresh user data
        if (this.userModel) {
          const user = await this.userModel.findByPk(decoded.id);
          
          if (!user || !user.active) {
            return res.status(401).json({ 
              success: false,
              error: 'Invalid token or user disabled' 
            });
          }

          // Attach user to request
          req.user = {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role
          };
        } else {
          // Use decoded token data
          req.user = {
            id: decoded.id,
            username: decoded.username,
            role: decoded.role
          };
        }

        next();
      } catch (error) {
        if (error.name === 'JsonWebTokenError') {
          return res.status(401).json({ 
            success: false,
            error: 'Invalid token' 
          });
        }
        
        if (error.name === 'TokenExpiredError') {
          return res.status(401).json({ 
            success: false,
            error: 'Token expired' 
          });
        }

        console.error('Authentication error:', error);
        return res.status(500).json({ 
          success: false,
          error: 'Authentication failed' 
        });
      }
    };
  }

  /**
   * Require specific role(s)
   */
  requireRole(...roles) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ 
          success: false,
          error: 'Not authenticated' 
        });
      }

      if (!roles.includes(req.user.role)) {
        return res.status(403).json({ 
          success: false,
          error: 'Insufficient permissions',
          required: roles,
          current: req.user.role
        });
      }

      next();
    };
  }

  /**
   * Optional authentication (doesn't fail if no token)
   */
  optionalAuth() {
    return async (req, res, next) => {
      try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
          return next();
        }

        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, this.jwtSecret);

        if (this.userModel) {
          const user = await this.userModel.findByPk(decoded.id);
          if (user && user.active) {
            req.user = {
              id: user.id,
              username: user.username,
              email: user.email,
              role: user.role
            };
          }
        } else {
          req.user = {
            id: decoded.id,
            username: decoded.username,
            role: decoded.role
          };
        }

        next();
      } catch (error) {
        // Ignore errors for optional auth
        next();
      }
    };
  }

  /**
   * Check if user can perform action on model
   */
  canAccessModel(modelName, action = 'read') {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ 
          success: false,
          error: 'Not authenticated' 
        });
      }

      // Role-based permissions
      const permissions = {
        'SUPER_ADMIN': ['create', 'read', 'update', 'delete'],
        'ADMIN': ['create', 'read', 'update', 'delete'],
        'EDITOR': ['create', 'read', 'update'],
        'VIEWER': ['read']
      };

      const userPermissions = permissions[req.user.role] || [];

      if (!userPermissions.includes(action)) {
        return res.status(403).json({ 
          success: false,
          error: `Role ${req.user.role} cannot ${action} ${modelName}` 
        });
      }

      next();
    };
  }
}

module.exports = AuthMiddleware;
