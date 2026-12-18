export const tenants = {
  acme: {
    id: 'acme',
    name: 'Acme Corp',
    domain: 'acme.localhost',
    logo: '/images/acme/logo.svg',

    dimensions: {
      sidebar: {
        expanded: 240,
        collapsed: 70,
      },
      header: {
        height: 60,
        padding: 'pr-1 pl-3 py-4',
      },
      logo: {
        expanded: 'h-16 w-16',
        collapsed: 'h-12 w-12',
      },
      slogan: {
        height: 'h-6',
        maxWidth: 'max-w-[180px]',
      },
    },

    theme: {
      primary: '#3B82F6',
      secondary: '#8B5CF6',
      accent: '#10B981',
    },
    colors: {
      light: {
        background: '#F9FAFB',
        card: '#FFFFFF',
        text: '#111827',
      },
      dark: {
        background: '#111827',
        card: '#1F2937',
        text: '#F9FAFB',
      },
    },
    features: {
      courses: true,
      certifications: true,
      community: true,
      enterprise: true,
    },
    contact: {
      email: 'contato@acme.com',
      phone: '+55 11 9999-9999',
    },
  },
}

export function detectTenant() {
  const savedTenantId = localStorage.getItem('tenant_id')
  if (savedTenantId && tenants[savedTenantId]) {
    return tenants[savedTenantId]
  }

  const urlParams = new URLSearchParams(window.location.search)
  const tenantParam = urlParams.get('tenant')
  if (tenantParam && tenants[tenantParam]) {
    localStorage.setItem('tenant_id', tenantParam)
    return tenants[tenantParam]
  }

  const hostname = window.location.hostname
  if (hostname.includes('acme')) {
    localStorage.setItem('tenant_id', 'acme')
    return tenants.acme
  }

  const envTenant = import.meta.env.VITE_TENANT || 'acme'
  localStorage.setItem('tenant_id', envTenant)
  return tenants[envTenant] || tenants.acme
}

export function getTenantById(id) {
  return tenants[id] || tenants.acme
}
