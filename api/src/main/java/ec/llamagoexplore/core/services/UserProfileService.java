package ec.llamagoexplore.core.services;

import ec.llamagoexplore.core.exceptions.CustomException;
import ec.llamagoexplore.core.mappers.UserMapper;
import ec.llamagoexplore.core.models.File;
import ec.llamagoexplore.core.models.User;
import ec.llamagoexplore.core.payload.request.UpdateAvatarRequest;
import ec.llamagoexplore.core.payload.request.UpdateUserRequest;
import ec.llamagoexplore.core.repository.UserRepository;
import ec.llamagoexplore.core.security.services.AuthService;
import ec.llamagoexplore.core.security.services.RefreshTokenService;
import ec.llamagoexplore.core.utils.FileUtils;
import ec.llamagoexplore.core.utils.ResponseUtil;
import org.apache.commons.lang3.StringUtils;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import lombok.extern.slf4j.Slf4j;
import java.io.IOException;
import java.util.Date;
import java.util.Locale;

@Slf4j
@Service
public class UserProfileService {

    private final UserRepository userRepository;
    private final MessageSource messageSource;
    private final UserMapper userMapper;
    private final AuthService authenticationService;
    private final PasswordEncoder passwordEncoder;
    private final FileUtils fileUtils;
    private final S3Service s3Service;
    private final RefreshTokenService refreshTokenService;


    public UserProfileService(UserRepository userRepository , MessageSource messageSource, UserMapper userMapper, AuthService authenticationService,PasswordEncoder passwordEncoder, FileUtils fileUtils, S3Service s3Service, RefreshTokenService refreshTokenService) {
        this.userRepository = userRepository;
        this.messageSource = messageSource;
        this.userMapper = userMapper;
        this.authenticationService = authenticationService;
        this.passwordEncoder = passwordEncoder;
        this.fileUtils = fileUtils;
        this.s3Service = s3Service;
        this.refreshTokenService = refreshTokenService;
    }

    public ResponseEntity<?> getUserProfile() {
        Locale locale = LocaleContextHolder.getLocale();
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User userTmp = (User)authentication.getPrincipal();
        User user = userRepository.findByEmail(userTmp.getEmail())
                .orElseThrow(() ->  { String userNotFoundMessage = messageSource.getMessage("user.profile.notFound",null,"Perfil no encontrado", locale);
                    return new CustomException(userNotFoundMessage, 404);});
        return ResponseUtil.success(userMapper.toUserDto(user));
    }

    public ResponseEntity<?> updateUserProfile(UpdateUserRequest updateUserRequest) {
        Locale locale = LocaleContextHolder.getLocale();
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User userTmp = (User)authentication.getPrincipal();
        User user = userRepository.findByEmail(userTmp.getEmail())
                .orElseThrow(() ->  { String userNotFoundMessage = messageSource.getMessage("user.profile.notFound",null,"Perfil no encontrado", locale);
                    return new CustomException(userNotFoundMessage, 404);});

        if(StringUtils.isNoneEmpty(updateUserRequest.getName()) ){
            user.setName(updateUserRequest.getName());
        }
        if(StringUtils.isNoneEmpty(updateUserRequest.getPhone())){
            user.setPhone(updateUserRequest.getPhone());
        }
        if(StringUtils.isNoneEmpty(updateUserRequest.getEmail())){
            user.setEmail(updateUserRequest.getEmail());
        }
        boolean passwordChanged = StringUtils.isNoneEmpty(updateUserRequest.getPassword());
        if(passwordChanged){
            user.setPassword(passwordEncoder.encode(updateUserRequest.getPassword()));
        }
        userRepository.save(user);
        if (passwordChanged) {
            // Other devices must sign in again with the new password
            refreshTokenService.revokeAllForUser(user.getId());
        }
        return ResponseUtil.success(userMapper.toUserDto(user));
    }

    public ResponseEntity<?> updateAvatar(UpdateAvatarRequest updateAvatarRequest) {
        Locale locale = LocaleContextHolder.getLocale();
        if (updateAvatarRequest == null || StringUtils.isBlank(updateAvatarRequest.getImageBase64())) {
            String message = messageSource.getMessage("user.profile.avatar.required", null, "La imagen es requerida", locale);
            throw new CustomException(message, HttpStatus.BAD_REQUEST.value());
        }
        User user = getUserOnSession(locale);

        File avatar;
        try {
            avatar = fileUtils.saveImageBase64(updateAvatarRequest.getImageBase64());
        } catch (IOException | IllegalArgumentException e) {
            String message = messageSource.getMessage("user.profile.avatar.invalid", null, "La imagen no pudo ser guardada", locale);
            throw new CustomException(message, HttpStatus.BAD_REQUEST.value());
        }

        File previousAvatar = user.getAvatar();
        user.setAvatar(avatar);
        userRepository.save(user);
        deleteAvatarFile(previousAvatar);
        return ResponseUtil.success(userMapper.toUserDto(user));
    }

    public ResponseEntity<?> deleteAvatar() {
        Locale locale = LocaleContextHolder.getLocale();
        User user = getUserOnSession(locale);
        File previousAvatar = user.getAvatar();
        user.setAvatar(null);
        userRepository.save(user);
        deleteAvatarFile(previousAvatar);
        return ResponseUtil.success(userMapper.toUserDto(user));
    }

    private User getUserOnSession(Locale locale) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User userTmp = (User)authentication.getPrincipal();
        return userRepository.findByEmail(userTmp.getEmail())
                .orElseThrow(() ->  { String userNotFoundMessage = messageSource.getMessage("user.profile.notFound",null,"Perfil no encontrado", locale);
                    return new CustomException(userNotFoundMessage, 404);});
    }

    // The new avatar is already saved, so a failure here only leaves an orphan file in S3
    private void deleteAvatarFile(File avatar) {
        if (avatar == null || StringUtils.isBlank(avatar.getFullPath())) {
            return;
        }
        try {
            s3Service.deleteFile(avatar.getFullPath());
        } catch (Exception e) {
            log.warn("Could not delete previous avatar {}", avatar.getFullPath(), e);
        }
    }

    public ResponseEntity<?> deleteUserProfile(String authHeader) {
        Locale locale = LocaleContextHolder.getLocale();
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User userTmp = (User)authentication.getPrincipal();
        User user = userRepository.findByEmail(userTmp.getEmail())
                .orElseThrow(() ->  { String userNotFoundMessage = messageSource.getMessage("user.profile.notFound",null,"Perfil no encontrado", locale);
                    return new CustomException(userNotFoundMessage, 404);});
        user.setDeletedAt(new Date());
        userRepository.save(user);
        refreshTokenService.revokeAllForUser(user.getId());
        authenticationService.doLogout(authHeader);
        String successMessage = messageSource.getMessage("user.profile.success.delete", null,"Usuario eliminado con éxito",locale);
        return ResponseUtil.success(successMessage);
    }
}
