import { Routes, RouterOutlet } from '@angular/router';
import { AjouterProjet } from './components/projet/ajouter-projet/ajouter-projet';
import { ProjetComponent } from './components/projet/projet-component/projet-component';
import { DetailProjet } from './components/projet/detail-projet/detail-projet';
import { PhaseDetail } from './components/projet/phase-detail/phase-detail';
import { LoginComponent } from './components/user/login-component/login-component';
import { RegisterComponent } from './components/user/register-component/register-component';
import { Accueil } from './components/accueil/accueil';
import { unAuthGuard } from './guards/un-auth.guard';
import { authGuard } from './guards/auth.guard';
import { Document } from './components/documents/document/document';
import { Profil } from './components/user/profil/profil';
import { TypesProjet } from './components/types-projet/types-projet';
import { adminGuard } from './guards/admin.guard';
import { TacheComponent } from './components/tache-component/tache-component';
import { ListeTypesProjet } from './components/liste-types-projet/liste-types-projet';
import { DetailTypeProjet } from './components/detail-type-projet/detail-type-projet';
import { ListUser } from './components/user/list-user/list-user';
import { DetailUser } from './components/user/detail-user/detail-user';
import { ChangeRequest } from './components/change-request/change-request';
import { ChatComponent } from './components/chat-component/chat-component';
import { ChatPageComponent } from './components/chat-page-component/chat-page-component';
import { Dashboard } from './components/dashboard/dashboard';
import { AiChat } from './components/ai-chat/ai-chat';
import { DocumentDetail } from './components/documents/document-detail/document-detail';
import { Notifications } from './components/notifications/notifications';
import { Cadence } from './components/cadence/cadence';
import { AdminCreateUser } from './components/user/admin-create-user/admin-create-user';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [unAuthGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [unAuthGuard] },
  { 
  path: 'admin/create-user',
  component: AdminCreateUser,
  canActivate: [authGuard, 
    adminGuard
  ] // 🔥 
},

  //  { path: 'projet', component: ProjetListComponent, canActivate: [AuthGuard] },

  // { path: '', pathMatch: 'full', redirectTo: 'projet' },
  // { path: '**', redirectTo: 'login' },

  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'projet', component: ProjetComponent , canActivate: [authGuard]  },
   { path: 'profil', component: Profil },
   {path:'listUser' , component:ListUser},
   { path: 'users/:id', component: DetailUser },
  { path: 'ajouterProjet', component: AjouterProjet },
  {path: 'detailProjet/:id', component: DetailProjet},
  { path: 'projet/:id/phase/:phaseId', component: PhaseDetail },
  {path:'accueil', component:Accueil},
  {path:'document', component:Document},

  {path: 'documents/:id', component:DocumentDetail },
  {path:'tache' , component:TacheComponent},
  {path:'typesProjet',component:ListeTypesProjet , canActivate: [authGuard, 
    adminGuard
  ]},
  { path: 'typeProjet/:id', component: DetailTypeProjet },
 { 
  path: 'types_projet',
  component: TypesProjet,
  canActivate: [authGuard, 
    adminGuard
  ] // 🔥 
},
{path: 'changeRequest' , component: ChangeRequest},
{path: 'chat', component:ChatPageComponent},
{path:'dashboard', component:Dashboard},
{path:'aiChat', component:AiChat},
{path:'notifications', component:Notifications},
{path:'cadence', component: Cadence},

  { path: '**', redirectTo: 'login' },

];
