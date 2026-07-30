# Turnia — SaaS de turnos multi-tenant

Plataforma de reservas para profesionales de la salud y la estética. Una sola base de
código sirve a **múltiples negocios independientes**, cada uno con su marca, su agenda y
su suscripción, y adapta la interfaz al rubro.

> **Demo pública** — versión anonimizada de un producto en desarrollo. El nombre, los
> negocios, los pacientes y todos los datos de esta demo son ficticios.

**▶ Probalo acá: [turnia-saas-production.up.railway.app](https://turnia-saas-production.up.railway.app)**

| Entrar como | URL | Usuario | Contraseña |
|---|---|---|---|
| **Paciente** (reserva pública) | `/kine-andrade` · `/estudio-bella` | — | — |
| **Profesional** (su panel) | `/panel` | `kine-demo@turnia.app` | `demo1234` |
| **Super-admin** (el SaaS) | `/admin` | `admin@turnia.app` | `demo1234` |

---

## Qué resuelve

Un turnero para un consultorio parece simple hasta que aparecen las tres cosas que lo
vuelven un SaaS de verdad:

1. **Cada profesional es un negocio aparte.** Su agenda, sus servicios, sus pacientes y su
   página pública no se tienen que cruzar nunca con los de otro.
2. **El rubro cambia el vocabulario.** Un kinesiólogo atiende *pacientes* en *sesiones*;
   un centro de estética atiende *clientes* con *turnos*. Es el mismo código, pero si la
   UI le habla mal al usuario, no lo usa.
3. **Alguien tiene que cobrar la suscripción.** El dueño del SaaS necesita ver su MRR, dar
   de alta profesionales, pausar a quien no pagó y poder entrar al panel de un cliente para
   darle soporte.

Turnia resuelve las tres desde un solo deploy.

## Tres entradas, tres roles

**Paciente** — `/{slug}`
Página pública de cada profesional: elige servicio, ve los horarios realmente disponibles y
reserva con sus datos. Después ingresa con su teléfono para ver sus turnos, reprogramar y
leer las indicaciones que le dejó el profesional.

**Profesional** — `/panel`
Login centralizado por email (sin slug: el sistema lo lleva a *su* panel). Dashboard con
KPIs, agenda con cambio de estado, alta y baja de servicios, ficha de pacientes,
configuración de disponibilidad por día con múltiples franjas, y **ficha post-sesión** por
turno con dos campos separados: evolución privada e indicaciones que sí ve el paciente.
Si la suscripción está pausada o cancelada, el panel se bloquea.

**Super-admin** — `/admin`
El panel del dueño del SaaS, restringido por allowlist de emails. MRR y activos, alta de
profesionales (crea el usuario de Auth y su tenant), edición de plan, estado y precio de
cada suscripción, reset de contraseña e **impersonación**: entrar al panel de un
profesional para dar soporte sin pedirle la clave.

## Stack

**Next.js 14** (App Router, Server Actions) · **TypeScript** · **Tailwind + shadcn/ui**
**Supabase** — Postgres + Auth · **Drizzle ORM** · Deploy en **Railway**

Las mutaciones van por Server Actions, sin API REST intermedia.

## Decisiones de arquitectura que vale la pena mirar

**Multi-tenant preparado para subdominios, corriendo hoy en paths.**
El middleware (`lib/supabase/middleware.ts`) resuelve el tenant leyendo el host. Si
`NEXT_PUBLIC_ROOT_DOMAIN` está definido, `kine-andrade.turnia.app` → panel de ese negocio;
si no lo está, el mismo código funciona en modo path (`/kine-andrade`). Migrar de uno a
otro es configurar un wildcard DNS y una variable — sin tocar una sola página.

| Rol | Modo path (hoy) | Modo subdominio |
|---|---|---|
| Paciente | `/{slug}` | `{slug}.turnia.app` |
| Profesional | `/panel` | `app.turnia.app` |
| Super-admin | `/admin` | `admin.turnia.app` |

**Theming por vertical** (`lib/vertical.ts`)
La vertical del tenant (`kine` / `estetica`) define paleta y terminología. La UI no tiene
condicionales sueltos: pide la etiqueta al módulo de vertical y este responde "paciente" o
"cliente", "sesión" o "turno". Sumar un rubro nuevo es agregar una entrada, no editar
pantallas.

**Disponibilidad como dato, no como código**
La agenda no asume "de 9 a 18". Cada tenant guarda un JSON de disponibilidad con franjas
múltiples por día, y los slots libres se calculan cruzando esa configuración con los turnos
ya tomados y la duración del servicio elegido.

**Conexión por pooler**
La conexión directa de Supabase es solo IPv6, que no sirve en varios hosts. Todo va por el
pooler IPv4 en el puerto 6543, con la conexión directa reservada para generar migraciones.

## Correrlo local

```bash
git clone https://github.com/nahueldelavega/turnia-saas.git
cd turnia-saas
npm install

cp .env.example .env.local     # completá con tu proyecto de Supabase

npm run db:migrate             # aplica las migraciones
npm run seed                   # crea los usuarios de Auth + datos demo
npm run dev                    # → http://localhost:3000
```

Necesitás un proyecto de Supabase (el plan gratuito alcanza). Las variables están
documentadas en `.env.example`.

## Estructura

```
app/
  (public)/[slug]/     página pública del profesional: reserva, mis turnos, reprogramar
  panel/               panel del profesional (agenda, servicios, pacientes, ajustes)
  admin/               panel del dueño del SaaS (suscripciones, alta, impersonación)
  api/whatsapp/        webhook y test de WhatsApp Cloud API
components/            UI compartida (shadcn) + componentes por rol
db/
  schema.ts            esquema Drizzle
  migrations/          migraciones SQL
  seed.mjs             datos de la demo
lib/
  supabase/            clientes server/browser + middleware de tenant
  vertical.ts          theming y terminología por rubro
  auth-tenant.ts       resolución del profesional autenticado
  auth-admin.ts        allowlist del super-admin
```

## Estado

Es un MVP funcional, no un producto terminado. Lo que falta y está identificado:

- Aislamiento multi-tenant por capa de aplicación; **RLS en Postgres** queda como
  endurecimiento pendiente.
- El ingreso del paciente es liviano (por teléfono); el OTP real por WhatsApp entra con la
  integración de mensajería.
- Cobros (MercadoPago) y recordatorios automáticos: diseñados, no implementados.

---

Autor: [Nahuel de la Vega](https://github.com/nahueldelavega)
