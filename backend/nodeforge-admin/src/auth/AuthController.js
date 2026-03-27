/**
 * AuthController
 * 
 * Handles authentication operations including login, logout, and user management.
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

class AuthController {
  constructor(userModel, jwtSecret = 'your-secret-key-change-in-production') {
    this.userModel = userModel;
    this.jwtSecret = jwtSecret;
    this.saltRounds = 10;
  }

  /**
   * Login user
   */
  async login(req, res) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ 
          success: false,
          error: 'Username and password are required' 
        });
      }

      // Find user
      const user = await this.userModel.findOne({ 
        where: { username } 
      });

      if (!user) {
        return res.status(401).json({ 
          success: false,
          error: 'Invalid credentials' 
        });
      }

      // Check password
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return res.status(401).json({ 
          success: false,
          error: 'Invalid credentials' 
        });
      }

      // Check if active
      if (!user.active) {
        return res.status(403).json({ 
          success: false,
          error: 'Account is disabled' 
        });
      }

      // Generate token
      const token = jwt.sign(
        { 
          id: user.id, 
          username: user.username, 
          role: user.role 
        },
        this.jwtSecret,
        { expiresIn: '24h' }
      );

      // Update last login
      await user.update({ lastLogin: new Date() });

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Internal server error' 
      });
    }
  }

  /**
   * Logout user
   */
  async logout(req, res) {
    // With JWT, logout is handled client-side by removing token
    res.json({ 
      success: true, 
      message: 'Logged out successfully' 
    });
  }

  /**
   * Get current user info
   */
  async me(req, res) {
    try {
      if (!req.user) {
        return res.status(401).json({ 
          success: false,
          error: 'Not authenticated' 
        });
      }

      // Get fresh user data
      const user = await this.userModel.findByPk(req.user.id, {
        attributes: ['id', 'username', 'email', 'role', 'active', 'lastLogin']
      });

      if (!user) {
        return res.status(404).json({ 
          success: false,
          error: 'User not found' 
        });
      }

      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          active: user.active,
          lastLogin: user.lastLogin
        }
      });
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Internal server error' 
      });
    }
  }

  /**
   * Change password
   */
  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.user.id;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ 
          success: false,
          error: 'Current password and new password are required' 
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ 
          success: false,
          error: 'New password must be at least 6 characters' 
        });
      }

      // Find user
      const user = await this.userModel.findByPk(userId);
      
      if (!user) {
        return res.status(404).json({ 
          success: false,
          error: 'User not found' 
        });
      }

      // Verify current password
      const valid = await bcrypt.compare(currentPassword, user.password);
      if (!valid) {
        return res.status(401).json({ 
          success: false,
          error: 'Current password is incorrect' 
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, this.saltRounds);
      
      // Update password
      await user.update({ password: hashedPassword });

      res.json({ 
        success: true, 
        message: 'Password changed successfully' 
      });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Internal server error' 
      });
    }
  }

  /**
   * Create initial admin user (for setup)
   */
  async createInitialAdmin(username, email, password) {
    try {
      // Check if any admin exists
      const existingAdmin = await this.userModel.findOne({
        where: { role: 'SUPER_ADMIN' }
      });

      if (existingAdmin) {
        console.log('Admin user already exists');
        return null;
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, this.saltRounds);

      // Create admin user
      const admin = await this.userModel.create({
        username,
        email,
        password: hashedPassword,
        role: 'SUPER_ADMIN',
        active: true
      });

      console.log(`✅ Initial admin user created: ${username}`);
      return admin;
    } catch (error) {
      console.error('Create initial admin error:', error);
      throw error;
    }
  }
}

module.exports = AuthController;
