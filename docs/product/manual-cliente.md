# Manual de Usuario — Panel de Administración

Status: manual

Usa este documento para soporte, UX funcional o documentación para clientes.
No lo uses para decisiones de arquitectura o implementación técnica salvo que la tarea trate ese flujo.

> **Audiencia:** Administradores del sistema contratado (clientes del proveedor).

---

## Acceso

Entra en la URL que te proporcionó tu proveedor con tu email o nombre de usuario y contraseña.

**¿Olvidaste tu contraseña?**
Haz clic en el enlace de recuperación de contraseña en la pantalla de inicio de sesión, ingresa tu email y recibirás un enlace de recuperación. El enlace expira en 60 minutos.

**Primera vez que entras:** si tu cuenta requiere verificación de email, revisa tu bandeja de entrada antes de intentar iniciar sesión.

---

## Dashboard

Pantalla de inicio con el resumen del sistema. Verás las métricas a las que tienes acceso según tu rol: usuarios registrados, roles configurados, actividad reciente. Es solo informativo — no requiere ninguna acción.

---

## Usuarios

Aquí gestionas las cuentas de las personas que acceden al sistema.

### Ver el listado

Todos los usuarios aparecen en la tabla. Usa el buscador para encontrar uno por nombre, email o username. Puedes filtrar por estado.

### Crear un usuario nuevo

Clic en el botón para crear un nuevo usuario. Completa los siguientes campos:

| Campo | Descripción |
|---|---|
| Nombre completo | Nombre visible en el sistema |
| Email | Se usa para iniciar sesión y recibir notificaciones |
| Username | Alternativa al email para iniciar sesión (opcional) |
| Contraseña | Mínimo 12 caracteres, con mayúsculas, minúsculas y números |
| Rol | Define qué puede hacer el usuario (ver sección Roles) |
| Estado | Activo para que pueda entrar, Inactivo para bloquearlo |

### Editar un usuario

Clic en el ícono de lápiz. Puedes actualizar cualquier dato. Si no quieres cambiar la contraseña, deja ese campo vacío.

### Desactivar un usuario

En lugar de eliminar, cambia el estado a **Inactivo**. El usuario no podrá iniciar sesión pero sus datos se conservan. Puedes reactivarlo cuando quieras.

### Eliminar un usuario

Acción permanente. Solo hazlo si estás seguro — no se puede deshacer.

---

## Roles

Los roles agrupan permisos. Cada usuario tiene un rol que determina a qué secciones del panel puede acceder.

### Ver los roles disponibles

La tabla muestra cada rol y cuántos permisos tiene asignados.

### Crear un rol

Ponle un nombre descriptivo (ej: "Supervisor", "Soporte", "Auditor"). Después asígnale permisos.

### Asignar permisos

Clic en el ícono de llave (🔑) junto al rol. Aparece la lista completa de permisos disponibles — selecciona los que correspondan. Los cambios aplican a todos los usuarios con ese rol de inmediato.

> **Recomendación:** crea un rol por tipo de función en tu organización. No asignes todos los permisos a todos — el principio de mínimo privilegio protege tu operación.

### Eliminar un rol

Solo es posible si ningún usuario lo tiene actualmente asignado.

---

## Auditoría

Registro de todas las acciones realizadas en el sistema: quién hizo qué y cuándo.

Útil para:
- Investigar cambios no autorizados
- Confirmar que una acción se realizó
- Reportes de cumplimiento

Puedes filtrar por usuario, tipo de acción y rango de fechas. Los registros son de solo lectura — no se pueden borrar.

---

## Security

Muestra todos los intentos de inicio de sesión en el sistema: exitosos, fallidos y bloqueados.

**Para qué sirve:**
- Detectar si alguien está intentando acceder a cuentas sin autorización
- Identificar usuarios que no recuerdan su contraseña
- Ver desde qué IPs se accede al sistema

Puedes filtrar por IP, estado del intento y fechas.

---

## Tu Perfil

Accede desde el menú superior o desde el sidebar.

- **Datos personales:** actualiza tu nombre, email y username.
- **Contraseña:** para cambiarla necesitas ingresar tu contraseña actual. Si no la recuerdas, cierra sesión y usa el enlace de recuperación de contraseña en la pantalla de inicio de sesión.
- **Sesiones activas:** verás todos los dispositivos donde tienes sesión abierta. Puedes cerrar sesiones individuales o todas excepto la actual. Hazlo si crees que alguien más tiene acceso a tu cuenta.

---

## Preguntas frecuentes

**Un usuario no puede entrar**
Verifica en la sección Usuarios que su estado sea **Activo** y que el email sea correcto. Si reporta contraseña incorrecta, edita su perfil y asígnale una nueva.

**¿Puedo tener el mismo email en dos usuarios?**
No — el email es único por usuario en el sistema.

**Cambié el rol de un usuario, ¿cuándo aplica?**
Inmediatamente. La próxima vez que el usuario realice una acción, el sistema usa sus nuevos permisos.

**¿Qué pasa si intento eliminar un rol que tiene usuarios asignados?**
No puedes — el sistema lo impide hasta que reasignes o elimines esos usuarios.

**¿Cómo reporto un problema?**
Contacta a tu proveedor con una descripción del problema y, si es posible, la fecha y hora aproximada del evento visible en los logs de auditoría.
