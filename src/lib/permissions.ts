// src/lib/permissions.ts

export function hasPermission(
    permissions: readonly string[] | null | undefined,
    permission: string,
): boolean {
    if (!permissions || permissions.length === 0) {
        return false;
    }

    return permissions.includes(permission);
}

export function hasAnyPermission(
    permissions: readonly string[] | null | undefined,
    required: readonly string[],
): boolean {
    if (!required.length) {
        return true;
    }

    if (!permissions || permissions.length === 0) {
        return false;
    }

    return required.some((permission) => permissions.includes(permission));
}

export function hasAllPermissions(
    permissions: readonly string[] | null | undefined,
    required: readonly string[],
): boolean {
    if (!required.length) {
        return true;
    }

    if (!permissions || permissions.length === 0) {
        return false;
    }

    return required.every((permission) => permissions.includes(permission));
}
