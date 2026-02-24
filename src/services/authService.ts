import { prisma } from "@/src/lib/prisma";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { SECRET } from "@/src/lib/constants";

export type DecodedToken = { 
  id: number,
  email: string,
  isAdmin: boolean,
  iat: number,
  exp: number
}

export class AuthService {
  /**
   * Registers a new user.
   */
  async register(data: any) {
    const { email, password, username } = data;

    // 1. Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { 
        success: false, 
        message: "This email is already registered.", 
        status: 409 
      };
    }

    // 2. Create User
    const newUser = await prisma.user.create({
      data: {
        email,
        password: await bcrypt.hash(password, 10),
        username,
        balance: 100.0,
      },
    });

    return { 
      success: true, 
      message: "User created successfully", 
      user: newUser, 
      status: 201 
    };
  }

  /**
   * Logs in a user AND Generates an Insecure JWT
   * The Service doesn't care if it came from a GET or POST, it just checks credentials.
   */
  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    // FIXME: User enumeration vulnerability
    if (user === null) {
      return {
        success: false,
        message: "User is not registered",
        status: 404
      }
    }

    // Check password using bcrypt
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return { 
        success: false, 
        message: "Password is incorrect", 
        status: 401 
      };
    }

    // --- Vulnerability: Insecure JWT Generation ---
    //1. Weak Algorithm (HS256 is fine, but the secret is weak)
    //2. Sensitive Data Exposure: We put the 'isAdmin' flag explicitely in the token.
    // If a hacker changes 'isAdmin' to true and re-signs with "12345", they gain admin access.
    const token = jwt.sign(
      { 
        id: user.id,
        email: user.email,
        isAdmin: user.isAdmin },
      SECRET,
      { expiresIn: "1h" }
    );

    return { 
      success: true, 
      message: "Login successful", 
      token,
      user: { 
        id: user.id, 
        email: user.email, 
        isAdmin: user.isAdmin 
      },
      status: 200
    };
  }
}

// Export a singleton instance of the service
export const authService = new AuthService();