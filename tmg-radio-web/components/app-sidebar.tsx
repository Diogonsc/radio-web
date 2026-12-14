"use client"

import * as React from "react"
import {
  AudioWaveform,
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  Library,
  ListMusic,
  Mic2,
  Palette,
  Radio,
  Settings2,
  Users,
  Volume2,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavProjects } from "@/components/nav-projects"
import { NavUser } from "@/components/nav-user"
import { TeamSwitcher } from "@/components/team-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"
import { AuthUser } from "@/types"

const data = {
  teams: [
    {
      name: "TMG FM",
      logo: AudioWaveform,
      plan: "Management Hub",
    },
  ],
  navMain: [
    {
      title: "Dashboard",
      url: "/admin",
      icon: LayoutDashboard,
    },
    {
      title: "Biblioteca",
      url: "/admin/musicas",
      icon: Library,
      items: [
        { title: "Músicas", url: "/admin/musicas" },
        { title: "Upload", url: "/admin/upload" },
      ],
    },
    {
      title: "Playlists",
      url: "/admin/playlists",
      icon: ListMusic,
    },
    {
      title: "Programação",
      url: "/admin/programacao",
      icon: CalendarDays,
      items: [
        { title: "Grade semanal", url: "/admin/programacao" },
        { title: "Novo programa", url: "/admin/programacao/novo" },
      ],
    },
    {
      title: "Transmissão",
      url: "/admin/transmissao",
      icon: Radio,
    },
    {
      title: "Estatísticas",
      url: "/admin/analytics",
      icon: BarChart3,
    },
    {
      title: "Identidade",
      url: "/admin/identidade",
      icon: Palette,
    },
    {
      title: "Configurações",
      url: "/admin/configuracoes",
      icon: Settings2,
      items: [
        { title: "Geral", url: "/admin/configuracoes" },
        { title: "Assinatura", url: "/admin/assinatura" },
      ],
    },
  ],
  projects: [
    { name: "Spots", url: "/admin/spots", icon: Volume2 },
    { name: "Podcasts", url: "/admin/podcasts", icon: Mic2 },
    { name: "DJs", url: "/admin/djs", icon: Users },
  ],
}

export function AppSidebar({
  user,
  onLogout,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  user: AuthUser
  onLogout: () => void
}) {
  const projects = data.projects.filter((item) => item.url !== "/admin/djs" || user.role === "ADMIN")

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavProjects projects={projects} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser
          user={{ name: user.name, email: user.email, role: user.role }}
          onLogout={onLogout}
        />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
