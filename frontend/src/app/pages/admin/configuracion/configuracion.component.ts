import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { ConfiguracionService } from '../../../service/configuracion.service';
import { AuthService } from '../../../service/auth.service';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './configuracion.component.html',
})
export class ConfiguracionComponent implements OnInit {

  tabActiva = 'perfil';
  
  usuarioActual: any = null;
  emailEditado: string = ''; 

  passwordForm = { actual: '', nueva: '', confirmar: '' };

  infoClinica: any = { nombre: '', telefono: '', direccion: '', iva: 16, moneda: '$' };

  tiposCita: any[] = [];
  categorias: any[] = [];
  
  // Inicializamos precio en 0 porque ya no lo pediremos en el HTML
  nuevoTipoCita = { nombre: '', duracion: 30, precio: 0 };
  nuevaCategoria = { nombre: '' };

  constructor(
    private configService: ConfiguracionService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.usuarioActual = this.authService.getUsuarioActualValue();
    if (this.usuarioActual) {
        this.emailEditado = this.usuarioActual.email;
    }
    this.cargarConfiguraciones();
  }

  cargarConfiguraciones() {
     this.configService.infoClinica$.subscribe((res: any) => {
        this.infoClinica = res;
    });
    this.cargarTiposCita();
    this.cargarCategorias();
  }
  
  cargarTiposCita() {
    this.configService.getTiposCita().subscribe((res: any) => this.tiposCita = res.tipos || []);
  }
  
  cargarCategorias() {
    this.configService.getCategorias().subscribe((res: any) => this.categorias = res.categorias || []);
  }

  guardarPerfil() {
      if (!this.usuarioActual) return;

      if (!this.emailEditado.endsWith('@admin.com')) {
          Swal.fire('Correo Inválido', 'El correo del administrador debe terminar en <b>@admin.com</b>', 'warning');
          return;
      }

      this.configService.actualizarPerfilUsuario(this.usuarioActual.id, { email: this.emailEditado }).subscribe(res => {
          if(res.exito) {
              Swal.fire('Actualizado', 'Tu perfil ha sido actualizado. Por favor inicia sesión de nuevo.', 'success')
              .then(() => {
                  this.authService.logout();
              });
          } else {
              Swal.fire('Error', res.mensaje, 'error');
          }
      });
  }

  cambiarPassword() {
      if (this.passwordForm.nueva !== this.passwordForm.confirmar) {
          Swal.fire('Error', 'Las contraseñas no coinciden', 'error');
          return;
      }
      if (!this.usuarioActual) return;

      const payload = {
          user_id: this.usuarioActual.id,
          actual: this.passwordForm.actual,
          nueva: this.passwordForm.nueva
      };

      this.configService.cambiarPassword(payload).subscribe(res => {
          if(res.exito) {
              Swal.fire('Éxito', 'Contraseña actualizada', 'success');
              this.passwordForm = { actual: '', nueva: '', confirmar: '' };
          } else {
              Swal.fire('Error', res.mensaje, 'error');
          }
      });
  }

  guardarInfoClinica() {
      this.configService.guardarInfoClinica(this.infoClinica).subscribe(res => {
          if(res.exito) {
              Swal.fire('Guardado', 'La información de la clínica se actualizó y persistirá.', 'success');
          } else {
              Swal.fire('Error', 'No se pudo guardar la configuración.', 'error');
          }
      });
  }
  
  agregarTipoCita() {
      if(!this.nuevoTipoCita.nombre) return;
      
      // Forzamos el precio a 0 antes de enviar
      this.nuevoTipoCita.precio = 0;

      this.configService.addTipoCita(this.nuevoTipoCita).subscribe(res => {
          if(res.exito) { 
            this.cargarTiposCita(); 
            // Reiniciamos formulario
            this.nuevoTipoCita = { nombre: '', duracion: 30, precio: 0 }; 
            
            // Feedback visual rápido
            const Toast = Swal.mixin({
              toast: true,
              position: 'top-end',
              showConfirmButton: false,
              timer: 3000
            });
            Toast.fire({ icon: 'success', title: 'Tipo de cita agregado' });
          }
      });
  }

  eliminarTipoCita(id: number) {
      Swal.fire({
          title: '¿Eliminar?',
          text: "Se borrará este tipo de cita de la lista.",
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#ef4444', // Rojo
          cancelButtonColor: '#3b82f6', // Azul
          confirmButtonText: 'Sí, eliminar',
          cancelButtonText: 'Cancelar'
      }).then((result) => {
          if (result.isConfirmed) {
              this.configService.deleteTipoCita(id).subscribe(res => { 
                  if(res.exito) {
                      this.cargarTiposCita();
                      Swal.fire('Eliminado', 'El registro ha sido borrado.', 'success');
                  } else {
                      Swal.fire('Error', 'No se pudo eliminar. Verifique si hay citas usando este tipo.', 'error');
                  }
              });
          }
      });
  }

  agregarCategoria() {
      if(!this.nuevaCategoria.nombre) return;
      this.configService.addCategoria(this.nuevaCategoria).subscribe(res => {
          if(res.exito) { 
            this.cargarCategorias(); 
            this.nuevaCategoria = { nombre: '' }; 
          }
      });
  }
  
  eliminarCategoria(id: number) {
      Swal.fire({
        title: '¿Eliminar categoría?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        confirmButtonText: 'Sí, borrar'
      }).then((result) => {
        if (result.isConfirmed) {
            this.configService.deleteCategoria(id).subscribe(res => { 
                if(res.exito) this.cargarCategorias(); 
            });
        }
      });
  }

  cambiarTab(tab: string) { this.tabActiva = tab; }
}