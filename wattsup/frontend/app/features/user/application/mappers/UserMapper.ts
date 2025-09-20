import { UserRole } from "../../domain/User";

export class UserMapper {
  static userRoleToEntity(role: string): UserRole {
    switch (role) {
      case "USER":
        return UserRole.USER;
      case "ADMIN":
        return UserRole.ADMIN;
      default:
        throw new Error(`Invalid user role: ${role}`);
    }
  }

  static userRoleToDto(role: UserRole): string {
    switch (role) {
      case UserRole.USER:
        return "USER";
      case UserRole.ADMIN:
        return "ADMIN";
    }
  }
}
