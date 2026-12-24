import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './components/header/header.component';
import { HelpChatComponent } from './components/help-chat/help-chat.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, HelpChatComponent],
  templateUrl: './app.html',
})
export class App {}
