import { Link } from '@inertiajs/react';
import {
    BookOpen,
    LayoutGrid,
    NotebookPen,
    MessagesSquare,
    AudioLines,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    { title: 'Vue d’ensemble', href: dashboard(), icon: LayoutGrid },
    { title: 'Ma formation', href: '/formation', icon: BookOpen },
    {
        title: 'Diagnostic pédagogique',
        href: '/diagnostic',
        icon: MessagesSquare,
    },
    { title: 'Simulation orale', href: '/simulation', icon: AudioLines },
    { title: 'Atelier pédagogique', href: '/atelier', icon: NotebookPen },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
